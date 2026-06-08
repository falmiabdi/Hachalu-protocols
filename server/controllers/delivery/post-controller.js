const DeliveryJob = require("../../models/DeliveryJob");
const User = require("../../models/User");
const Order = require("../../models/Order");
const Shop = require("../../models/Shop");
const Conversation = require("../../models/Conversation");
const Message = require("../../models/Message");
const { emitMessage, emitToParticipants, emitToAll } = require("../../helpers/socket");
const { notifyAgentOfSelection } = require("../../helpers/notification-helper");

/* Helper: shopId on sub-orders / cart items is stored as the raw value
   AND its string form across legacy data. Match both so we can find the
   right shop document regardless of how the order was written. */
function shopIdMatchValues(shopId) {
  return [shopId, shopId.toString()];
}

function findSellerSubOrder(order, shopId) {
  const shopIdText = shopId.toString();
  return (order.subOrders || []).find((sub) => {
    if (!sub?.shopId) return false;
    return shopIdMatchValues(sub.shopId).some(
      (val) => String(val) === shopIdText
    );
  });
}

let GoogleGenAI;
try {
  GoogleGenAI = require("@google/genai").GoogleGenAI;
} catch (e) {
  console.log("Optional @google/genai package not found. Offline templates will be used.");
}

const getGeminiClient = () => {
  const key = process.env.GEMINI_API_KEY;
  if (GoogleGenAI && key && key !== "MY_GEMINI_API_KEY" && key.trim() !== "") {
    try {
      return new GoogleGenAI({
        apiKey: key,
      });
    } catch (err) {
      console.error("Failed to initialize GoogleGenAI:", err);
    }
  }
  return null;
};

/* The DeliveryJob state machine (posted→accepted→picked_up→in_transit→
   out_for_delivery→delivered) is finer-grained than the buyer-facing
   Order subOrder enum (pending/processing/shipped/in_transit/delivered/…).
   This map narrows the delivery side back down to a value the subOrder
   schema actually accepts so order.save() doesn't throw a validation
   error. Anything not listed stays at whatever the subOrder currently
   holds. */
const SUB_ORDER_STATUS_FROM_JOB = {
  accepted: "processing",
  picked_up: "shipped",
  in_transit: "in_transit",
  out_for_delivery: "in_transit",
  delivered: "delivered",
};

// Auto-determine vehicle based on weight (kg)
const determineVehicleType = (weight) => {
  if (!weight || weight <= 5) return "bicycle";
  if (weight <= 20) return "motorcycle";
  if (weight <= 200) return "car";
  if (weight <= 1000) return "van";
  return "truck";
};

// Create a new job. Supports two modes:
//   1. direct_job:    seller posts a custom dispatch with manually-typed fields.
//   2. order_delivery: seller picks one of their own paid sub-orders and the
//                      form is autofilled from it. The orderId+subOrderId
//                      passed here let us verify ownership, prevent duplicate
//                      dispatches for the same parcel, and snapshot product
//                      images so the agent's marketplace card is rich without
//                      a per-card Order lookup.
const createJob = async (req, res) => {
  try {
    const {
      itemTitle,
      itemType,
      itemDescription,
      pickupLocation,
      deliveryLocation,
      distanceKm,
      payout,
      payoutMethod,
      requiredVehicleType,
      weightCapacity,
      riskLevel,
      insuranceRequired,
      estimatedDays,
      deliveryWindow,
      contractTerms,
      agentLiabilityPercent,
      unreachableReceiverPlan,
      orderId,
      subOrderId,
    } = req.body;

    if (!itemTitle || !pickupLocation || !deliveryLocation) {
      return res.status(400).json({ success: false, message: "Missing required fields." });
    }

    /* ── Optional order linkage ─────────────────────────────────
       When the seller picked an existing sub-order in the Post
       Dispatch picker, we wire the new DeliveryJob to that order
       so:
         • assignAgentToJob can later set subOrder.deliveryAgent
         • the buyer↔seller↔agent chat thread is keyed correctly
         • agents see real product thumbnails in the marketplace
       We refuse silently if another active job already covers the
       same parcel — the picker filters those out, but a stale tab
       could still hit this. */
    let orderSnapshot = null;
    let jobType = "direct_job";
    let orderRef = null;
    let subOrderRef = null;

    if (orderId && subOrderId) {
      const order = await Order.findById(orderId);
      if (!order) {
        return res.status(404).json({ success: false, message: "Linked order not found." });
      }
      const shop = await Shop.findOne({ sellerId: req.user.id });
      if (!shop) {
        return res.status(403).json({ success: false, message: "Only the order's seller can dispatch it." });
      }
      const sub = order.subOrders.id(subOrderId) || findSellerSubOrder(order, shop._id);
      if (!sub || sub._id.toString() !== subOrderId) {
        return res.status(404).json({ success: false, message: "Sub-order not found." });
      }
      // Ownership check: the sub-order's shopId must belong to this seller.
      const ownsSub = shopIdMatchValues(shop._id).some(
        (v) => String(v) === String(sub.shopId)
      );
      if (!ownsSub) {
        return res.status(403).json({ success: false, message: "You don't own this sub-order." });
      }
      // Block double-posting of the same parcel.
      const dup = await DeliveryJob.findOne({
        subOrderRef: sub._id,
        status: { $nin: ["cancelled"] },
      }).select("_id status");
      if (dup) {
        return res.status(409).json({
          success: false,
          message: "A dispatch is already active for this order.",
        });
      }

      orderRef = order._id;
      subOrderRef = sub._id;
      jobType = "order_delivery";

      const items = (sub.items || []).map((it) => ({
        productId: it.productId,
        title: it.title,
        image: it.image,
        price: Number(it.price) || 0,
        quantity: Number(it.quantity) || 1,
      }));
      const itemCount = items.reduce((sum, it) => sum + it.quantity, 0);
      const grossValue = items.reduce(
        (sum, it) => sum + it.price * it.quantity,
        0
      );

      let buyerName = "";
      try {
        const buyer = await User.findById(order.userId).select("userName");
        buyerName = buyer?.userName || "";
      } catch (_) {
        /* buyer lookup is best-effort — never block job creation */
      }

      orderSnapshot = {
        itemCount,
        grossValue,
        buyerCity: order.addressInfo?.city || "",
        buyerName,
        items,
      };
    }

    const job = new DeliveryJob({
      postedBy: req.user.id,
      posterType: req.user.role === "seller" ? "seller" : "user",
      jobType,
      orderRef,
      subOrderRef,
      orderSnapshot,
      itemTitle,
      itemType: itemType || "general",
      itemDescription: itemDescription || "",
      pickupLocation,
      deliveryLocation,
      distanceKm: Number(distanceKm) || Math.floor(Math.random() * 50) + 5,
      payout: Number(payout) || Math.floor(Math.random() * 500) + 150,
      payoutMethod: payoutMethod || "cod",
      requiredVehicleType: requiredVehicleType || determineVehicleType(weightCapacity),
      weightCapacity: Number(weightCapacity) || 0,
      riskLevel: riskLevel || "low",
      insuranceRequired: insuranceRequired || false,
      estimatedDays: Number(estimatedDays) || 1,
      deliveryWindow,
      contractTerms: {
        liability: contractTerms?.liability || `${agentLiabilityPercent || 50}% liability on damage`,
        agentLiabilityPercent: agentLiabilityPercent || 50,
        unreachablePlan: unreachableReceiverPlan || contractTerms?.unreachablePlan || "Hold at local hub",
        customsHandling: contractTerms?.customsHandling || "",
        pickupDeadline: contractTerms?.pickupDeadline,
        deliveryDeadline: contractTerms?.deliveryDeadline,
      },
      status: "posted",
      trackingLogs: [
        {
          timestamp: new Date(),
          status: "posted",
          note: jobType === "order_delivery"
            ? "Sub-order dispatch posted to courier network."
            : "Direct cargo delivery job posted on marketplace.",
          location: pickupLocation.address || "Origin",
          updatedBy: "poster",
        },
      ],
    });

    await job.save();

    // Live broadcast — every agent currently looking at the marketplace
    // sees the new freight job appear at the top of their list without
    // having to manually refresh. The client filters on role so non-
    // agents harmlessly ignore the event. Mirrors how an Upwork client
    // sees jobs surface live as they're posted.
    try {
      emitToAll("job:new", {
        _id: job._id,
        itemTitle: job.itemTitle,
        itemType: job.itemType,
        status: job.status,
        postedAt: job.postedAt,
        pickupLocation: job.pickupLocation,
        deliveryLocation: job.deliveryLocation,
        payout: job.payout,
        estimatedDays: job.estimatedDays,
        jobType: job.jobType,
        orderSnapshot: job.orderSnapshot,
        contractTerms: job.contractTerms,
        payoutMethod: job.payoutMethod,
        requiredVehicleType: job.requiredVehicleType,
        riskLevel: job.riskLevel,
        applicants: [],
      });
    } catch (broadcastErr) {
      console.error("[createJob] job:new broadcast failed:", broadcastErr.message);
    }

    res.status(201).json({ success: true, data: job });
  } catch (e) {
    console.error("[createJob]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Get jobs posted by the logged-in user (seller or buyer)
const getMyPostedJobs = async (req, res) => {
  try {
    const jobs = await DeliveryJob.find({ postedBy: req.user.id })
      .sort({ createdAt: -1 })
      .populate("applicants.agentId", "userName email deliveryInfo");

    res.status(200).json({ success: true, data: jobs });
  } catch (e) {
    console.error("[getMyPostedJobs]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Get details of a single job
const getJobDetails = async (req, res) => {
  try {
    const job = await DeliveryJob.findById(req.params.jobId)
      .populate("postedBy", "userName email sellerInfo")
      .populate("applicants.agentId", "userName email deliveryInfo")
      .populate("selectedAgentId", "userName email deliveryInfo");

    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    res.status(200).json({ success: true, data: job });
  } catch (e) {
    console.error("[getJobDetails]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Generate the bilateral contract text (Gemini if available, else offline)
async function generateContractText(job, poster, agent, finalProposedPrice) {
  const client = getGeminiClient();
  let contractText = "";

  if (client) {
    try {
      const prompt = `
          You are the legal notary and logistics architect of "StarGebeya" (A premium global artisan e-commerce multi-vendor platform).
          Develop a formal and culturally ground-breaking Logistics & Carriage Agreement contract between:
          
          ARTISAN (POSTER): ${poster.userName}
          DELIVERY AGENT (STARGEBEYA VERIFIED - License ${agent.deliveryInfo?.licenseNumber || "N/A"}): ${agent.userName}
          
          CARGO UNDER DISCUSSION:
          - Item: ${job.itemTitle}
          - Category: ${job.itemType.toUpperCase()}
          - Specifications: ${job.itemDescription}
          
          FULFILLMENT ROUTE DETAILS:
          - Departure: ${job.pickupLocation?.address || "Origin"}
          - Global Destination: ${job.deliveryLocation?.address || "Destination"}
          - Expected Transit Period: ${job.estimatedDays} days
          
          FINANCIALS:
          - Carriage Service Fee: ${finalProposedPrice} Birr / USD
          - Payment Gateway Security Escrow: Enabled via ${job.payoutMethod.toUpperCase()}
          
          VITAL BINDING RESTRICTIONS & RESPONSIBILITIES:
          - CRASH/DAMAGE CLAUSE: The driver carries an absolute liability to pay ${job.contractTerms?.liability || "50%"} of calculated damages should physical accidents or severe drop crashes destroy the payload.
          - ABSENT RECIPIENT PLAN (Contingency Hand-over rules): ${job.contractTerms?.unreachablePlan || "Hold at local hub"}
          
          Write a concise, professional, elegant legal-binding agreement in clear sections:
          1. SCOPE OF SERVICES & TRANSIT ROUTE (Gondar, Addis Ababa, Custom Checkpoints, Global ports where applicable)
          2. LIABILITY & STRUCTURAL INTEGRITY (including the ${job.contractTerms?.liability || "50%"} crash reimbursement split)
          3. CONTINGENCY DISPATCH (Unreachable client handbook instructions: "${job.contractTerms?.unreachablePlan || "Hold at local hub"}")
          4. BILLING PROTOCOLS & ESCROW REL_METHOD (${job.payoutMethod.toUpperCase()})
          
          Ensure it is written in high professional layout. Keep it structurally clean (max 500 words).
        `;

        const result = await client.models.generateContent({
          model: "gemini-1.5-flash",
          contents: prompt,
        });
        contractText = result.text || "";
      } catch (gemErr) {
        console.error("Gemini contract generation failed, falling back to offline template:", gemErr);
      }
    }

    if (!contractText) {
      contractText = `
STARGEBEYA ARTISAN LOGISTICS CONTRACT AGREEMENT
Reference Code: SG-CONT-${job._id.toString().substring(0, 8).toUpperCase()}

PARTIES INVOLVED:
- Poster/Artisan: ${poster.userName}
- Selected Agent: ${agent.userName} (License No: ${agent.deliveryInfo?.licenseNumber || "N/A"})

CARGO UNDER SPECIFICATION:
- Description: ${job.itemTitle} (Category: ${job.itemType.toUpperCase()})
- Packaging notes: ${job.itemDescription}

TERMS OF RESPONSIBILITIES:
1. ROUTE SUMMARY: Scheduled departure from "${job.pickupLocation?.address || "Origin"}" reaching destination "${job.deliveryLocation?.address || "Destination"}" within ${job.estimatedDays} days.
2. DISPATCH FEES: Total cargo freight fee of ${finalProposedPrice} ETB/USD secured in StarGebeya system escrow.
3. PHYSICAL HARM Clause: Under verified damage of fragile materials, the Delivery Agent holds a firm liability of: "${job.contractTerms?.liability || "50%"}".
4. ABSENT CONTACT CLAUSE: If the consignee is unreachable at target location, the agent MUST immediately execute the designated contingency:
   ==> "${job.contractTerms?.unreachablePlan || "Hold at local hub"}"
5. GOVERNING CODES: Handled under standard StarGebeya Global artisan logistics ruleset.
      `.trim();
    }

  return contractText;
}

// Shared assignment: set selected agent, generate + attach contract,
// reject other applicants, and sync the linked sub-order. Returns the job.
async function assignAgentToJob(job, agentId, finalProposedPrice) {
  // Accept either a raw id string or a populated user doc.
  const agentIdStr = extractAgentId(agentId) || String(agentId);

  const agent = await User.findById(agentIdStr);
  if (!agent || agent.role !== "delivery_agent") {
    const err = new Error("Delivery agent not found.");
    err.statusCode = 404;
    throw err;
  }
  const poster = await User.findById(job.postedBy);
  const price = finalProposedPrice || job.payout;

  job.selectedAgentId = agentIdStr;
  job.status = "accepted";
  job.acceptedAt = new Date();
  job.applicants.forEach((a) => {
    const aid = (a.agentId?._id || a.agentId)?.toString();
    a.status = aid === agentIdStr ? "accepted" : "rejected";
  });

  job.contractContent = await generateContractText(job, poster, agent, price);
  job.trackingLogs.push({
    timestamp: new Date(),
    status: "accepted",
    note: "Bilateral contract draft established. Awaiting digital signatures.",
    location: job.pickupLocation?.address || "Origin",
    updatedBy: "system",
  });

  // If order_delivery: reflect the assignment on the linked sub-order
  if (job.jobType === "order_delivery" && job.orderRef && job.subOrderRef) {
    const order = await Order.findById(job.orderRef);
    if (order) {
      const subOrder = order.subOrders.id(job.subOrderRef);
      if (subOrder) {
        // Buyer-facing enum doesn't have "accepted"; closest equivalent
        // is "processing" (seller has confirmed and is preparing).
        subOrder.status = SUB_ORDER_STATUS_FROM_JOB.accepted;
        subOrder.deliveryAgent = agentIdStr;
        if (!subOrder.trackingInfo) subOrder.trackingInfo = {};
        if (!Array.isArray(subOrder.trackingInfo.statusHistory)) {
          subOrder.trackingInfo.statusHistory = [];
        }
        subOrder.trackingInfo.statusHistory.push({
          status: "accepted",
          timestamp: new Date(),
          note: `Agent ${agent.userName} assigned to this delivery.`,
        });
        await order.save();
      }
    }

    // Add the agent to the order conversation IMMEDIATELY (not only on
    // contract sign / handoff). Otherwise the agent can't see the buyer's
    // messages, the buyer's messages don't trigger their `user:<id>` socket
    // ping, and canAccess() rejects the agent if they try to open the
    // thread — that's the "seller talks to agent, message never arrives"
    // bug. Mirrors the participant-attach pattern used in
    // postAgentHandoffCard / sendMessage's support upsert.
    try {
      const conversation = await Conversation.findOne({
        key: `order:${job.orderRef}:${job.subOrderRef}`,
      });
      if (conversation) {
        const alreadyIn = conversation.participants.some(
          (p) => (p.user?._id || p.user)?.toString() === agentIdStr
        );
        if (!alreadyIn) {
          conversation.participants.push({ user: agentIdStr, role: "delivery_agent" });
          await conversation.save();
          // Ping the agent's personal room so their inbox (and the
          // seller's / buyer's lists) refresh and the thread appears
          // without a manual reload.
          emitToParticipants(conversation, "conversation:updated", {
            conversationId: conversation._id.toString(),
            lastMessage: conversation.lastMessage,
            lastMessageAt: conversation.lastMessageAt,
          });
        }
      }
    } catch (convErr) {
      console.error("[assignAgentToJob] participant attach failed:", convErr.message);
    }
  }

  await job.save();
  notifyAgentOfSelection(agent, job);
  // Marketplace housekeeping: the moment a seller accepts a bid, every
  // OTHER agent who had this job in their browse list should see it
  // disappear (it's no longer up for grabs). Broadcast a small payload
  // so clients can splice it out without a full refetch.
  try {
    emitToAll("job:taken", {
      _id: job._id.toString(),
      selectedAgentId: agentIdStr,
    });
  } catch (broadcastErr) {
    console.error("[assignAgentToJob] job:taken broadcast failed:", broadcastErr.message);
  }
  return job;
}

// Defensive id extractor: clients sometimes ship the populated user doc
// (e.g. {_id, userName, deliveryInfo}) straight through to the API. We
// accept both shapes and pull out the bare id so downstream comparisons
// against `a.agentId.toString()` actually match.
function extractAgentId(raw) {
  if (!raw) return null;
  if (typeof raw === "string") return raw;
  if (typeof raw === "object") {
    return (raw._id || raw.id || raw.agentId || "").toString();
  }
  return String(raw);
}

// Accept an existing bid from an agent who applied.
const selectAgentForJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const agentId = extractAgentId(req.body.agentId);
    if (!agentId) {
      return res.status(400).json({ success: false, message: "agentId is required." });
    }

    const job = await DeliveryJob.findById(jobId);
    if (!job) return res.status(404).json({ success: false, message: "Job not found." });
    if (job.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Only the poster can assign this job." });
    }
    if (job.status !== "posted") {
      return res.status(400).json({ success: false, message: "Job is already assigned or cancelled." });
    }

    const applicant = job.applicants.find(
      (a) => (a.agentId?._id || a.agentId).toString() === agentId
    );
    if (!applicant) {
      return res.status(400).json({ success: false, message: "Agent has not applied to this job." });
    }

    const updated = await assignAgentToJob(job, agentId, applicant.proposedPrice);
    res.status(200).json({ success: true, data: updated });
  } catch (e) {
    console.error("[selectAgentForJob]", e);
    res.status(e.statusCode || 500).json({ success: false, message: e.message || "Server error." });
  }
};

// Invite a specific agent directly (no prior bid). Adds them as an
// applicant and immediately assigns + generates the contract for signing.
const inviteAgentForJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const agentId = extractAgentId(req.body.agentId);
    if (!agentId) {
      return res.status(400).json({ success: false, message: "agentId is required." });
    }

    const job = await DeliveryJob.findById(jobId);
    if (!job) return res.status(404).json({ success: false, message: "Job not found." });
    if (job.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Only the poster can invite an agent." });
    }
    if (job.status !== "posted") {
      return res.status(400).json({ success: false, message: "Job is already assigned or cancelled." });
    }

    const agent = await User.findById(agentId);
    if (!agent || agent.role !== "delivery_agent") {
      return res.status(404).json({ success: false, message: "Delivery agent not found." });
    }

    // Record the invite as an applicant if not already present.
    if (!job.applicants.some((a) => (a.agentId?._id || a.agentId).toString() === agentId)) {
      job.applicants.push({
        agentId,
        proposedPrice: job.payout,
        proposalText: "Direct invitation from poster.",
        message: "Direct invitation from poster.",
        status: "applied",
      });
    }

    const updated = await assignAgentToJob(job, agentId, job.payout);
    res.status(200).json({
      success: true,
      message: "Agent invited and contract generated.",
      data: updated,
    });
  } catch (e) {
    console.error("[inviteAgentForJob]", e);
    res.status(e.statusCode || 500).json({ success: false, message: e.message || "Server error." });
  }
};

// Cancel a posted job
const cancelJob = async (req, res) => {
  try {
    const job = await DeliveryJob.findById(req.params.jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (job.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Unauthorized action." });
    }

    // Per spec: only the poster can cancel, and only while still posted.
    // Once an agent is assigned (or transit has begun), cancellation is a
    // dispute concern, not a unilateral delete.
    if (job.status !== "posted") {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel — job is '${job.status}'. Only posted jobs may be cancelled.`,
      });
    }

    job.status = "cancelled";
    job.trackingLogs.push({
      timestamp: new Date(),
      status: "cancelled",
      note: "Job deleted/cancelled by poster.",
      location: job.pickupLocation?.address || "Origin",
      updatedBy: "poster",
    });

    await job.save();

    // Pull the listing out of every agent's marketplace board live.
    try {
      emitToAll("job:taken", {
        _id: job._id.toString(),
        selectedAgentId: null,
        reason: "cancelled",
      });
    } catch (broadcastErr) {
      console.error("[cancelJob] job:taken broadcast failed:", broadcastErr.message);
    }

    res.status(200).json({ success: true, message: "Job successfully cancelled." });
  } catch (e) {
    console.error("[cancelJob]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Post a system "agent-handoff" message into the order conversation so the
// buyer (and seller) receive the agent's contact card the instant the
// bilateral contract is fully signed. Mirrors the existing payment-receipt
// card pattern (type:"order", cardData.kind:"agent-handoff") so ChatPanel
// renders it without any new message-shape plumbing.
async function postAgentHandoffCard(job) {
  const agent = await User.findById(job.selectedAgentId).select(
    "userName email profilePhoto deliveryInfo"
  );
  if (!agent) return;

  const conversation = await Conversation.findOne({
    key: `order:${job.orderRef}:${job.subOrderRef}`,
  });
  if (!conversation) return;

  // Make sure the agent is a participant — same defensive pattern used in
  // chat-controller when an admin first replies to a support thread.
  const agentIdStr = job.selectedAgentId.toString();
  const alreadyIn = conversation.participants.some(
    (p) => (p.user?._id || p.user)?.toString() === agentIdStr
  );
  if (!alreadyIn) {
    conversation.participants.push({ user: job.selectedAgentId, role: "delivery_agent" });
  }

  const cardData = {
    kind: "agent-handoff",
    jobId: job._id.toString(),
    contractRef: `SG-CONT-${job._id.toString().substring(0, 8).toUpperCase()}`,
    agentId: agentIdStr,
    agentName: agent.userName || "Delivery agent",
    agentPhoto: agent.profilePhoto || "",
    agentEmail: agent.email || "",
    agentPhone: agent.deliveryInfo?.phone || agent.deliveryInfo?.contactNumber || "",
    vehicleType: agent.deliveryInfo?.vehicleType || job.requiredVehicleType || "",
    licenseNumber: agent.deliveryInfo?.licenseNumber || "",
    pickupAddress: job.pickupLocation?.address || "",
    deliveryAddress: job.deliveryLocation?.address || "",
    estimatedDays: job.estimatedDays || null,
    unreachablePlan: job.contractTerms?.unreachablePlan || "Hold at local hub",
  };

  const message = await Message.create({
    conversation: conversation._id,
    sender: job.selectedAgentId, // system-of-record: the agent owns the handoff
    senderName: agent.userName || "Delivery agent",
    senderRole: "delivery_agent",
    type: "order",
    text: "",
    cardData,
    readBy: [job.selectedAgentId],
  });

  conversation.lastMessage = "🚚 Delivery agent assigned";
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();

  emitMessage(conversation, message.toObject());
}

// Sign the bilateral delivery contract (poster or selected agent)
const signContract = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { signature } = req.body;
    const userId = req.user.id;

    const job = await DeliveryJob.findById(jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (!job.contractContent) {
      return res.status(400).json({ success: false, message: "No contract has been generated for this job yet." });
    }

    const isPoster = job.postedBy.toString() === userId;
    const isAgent = job.selectedAgentId && job.selectedAgentId.toString() === userId;

    if (!isPoster && !isAgent) {
      return res.status(403).json({ success: false, message: "You are not a party to this contract." });
    }

    const now = new Date();
    const sigValue = signature || `${req.user.userName || "Party"} (e-signed ${now.toISOString()})`;

    if (!job.signatures) job.signatures = {};

    if (isPoster) {
      if (job.contractSignedByPoster) {
        return res.status(400).json({ success: false, message: "You have already signed this contract." });
      }
      job.contractSignedByPoster = true;
      job.signatures.posterSignature = sigValue;
      job.signatures.signedAtPoster = now;
    } else {
      if (job.contractSignedByAgent) {
        return res.status(400).json({ success: false, message: "You have already signed this contract." });
      }
      job.contractSignedByAgent = true;
      job.signatures.agentSignature = sigValue;
      job.signatures.signedAtAgent = now;
    }

    const bothSigned = job.contractSignedByPoster && job.contractSignedByAgent;

    job.trackingLogs.push({
      timestamp: now,
      status: job.status,
      note: bothSigned
        ? "Contract fully executed — both parties have signed. Pickup may begin."
        : `Contract signed by ${isPoster ? "poster" : "agent"}. Awaiting counter-signature.`,
      location: job.pickupLocation?.address || "Origin",
      updatedBy: isPoster ? "poster" : "agent",
    });

    await job.save();

    // Post the agent-handoff card into the linked order conversation once the
    // contract is fully executed. This is the canonical buyer↔agent handoff:
    // the buyer sees the assigned agent's contact card (avatar, phone, email,
    // vehicle, plate, contract reference) inside the order thread they
    // already use to talk to the seller, with no extra page to navigate to.
    if (bothSigned && job.jobType === "order_delivery" && job.orderRef && job.subOrderRef) {
      try {
        await postAgentHandoffCard(job);
      } catch (handoffErr) {
        console.error("[signContract] Failed to post handoff card:", handoffErr);
      }
    }

    res.status(200).json({
      success: true,
      message: bothSigned ? "Contract fully executed." : "Signature recorded.",
      data: job,
    });
  } catch (e) {
    console.error("[signContract]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = {
  createJob,
  getMyPostedJobs,
  getJobDetails,
  selectAgentForJob,
  inviteAgentForJob,
  cancelJob,
  signContract,
  // Shared so tracking-controller's updateJobStatus can translate its
  // own delivery-side updates onto the linked sub-order without
  // re-declaring the mapping.
  SUB_ORDER_STATUS_FROM_JOB,
};
