const prisma = require("../../lib/prisma");
const { emitMessage, emitToParticipants, emitToAll } = require("../../helpers/socket");
const { notifyAgentOfSelection } = require("../../helpers/notification-helper");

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
      return new GoogleGenAI({ apiKey: key });
    } catch (err) {
      console.error("Failed to initialize GoogleGenAI:", err);
    }
  }
  return null;
};

const SUB_ORDER_STATUS_FROM_JOB = {
  accepted: "processing",
  picked_up: "shipped",
  in_transit: "in_transit",
  out_for_delivery: "in_transit",
  delivered: "delivered",
};

const determineVehicleType = (weight) => {
  if (!weight || weight <= 5) return "bicycle";
  if (weight <= 20) return "motorcycle";
  if (weight <= 200) return "car";
  if (weight <= 1000) return "van";
  return "truck";
};

function extractAgentId(raw) {
  if (!raw) return null;
  if (typeof raw === "string") return raw;
  if (typeof raw === "object") {
    return (raw._id || raw.id || raw.agentId || "").toString();
  }
  return String(raw);
}

async function generateContractText(job, poster, agent, finalProposedPrice) {
  const client = getGeminiClient();
  let contractText = "";
  const agentDp = agent.deliveryProfile;

  if (client) {
    try {
      const prompt = `
          You are the legal notary and logistics architect of "Hachaaluu Protocols" (A premium global artisan e-commerce multi-vendor platform).
          Develop a formal and culturally ground-breaking Logistics & Carriage Agreement contract between:
          
          ARTISAN (POSTER): ${poster.userName}
          DELIVERY AGENT (HACHALU VERIFIED - License ${agentDp?.licenseNumber || "N/A"}): ${agent.userName}
          
          CARGO UNDER DISCUSSION:
          - Item: ${job.itemTitle}
          - Category: ${job.itemType.toUpperCase()}
          - Specifications: ${job.itemDescription}
          
          FULFILLMENT ROUTE DETAILS:
          - Departure: ${job.locations?.find((l) => l.locationType === "pickup")?.address || "Origin"}
          - Global Destination: ${job.locations?.find((l) => l.locationType === "delivery")?.address || "Destination"}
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
HACHALU PROTOCOLS ARTISAN LOGISTICS CONTRACT AGREEMENT
Reference Code: HP-CONT-${String(job.id).padStart(8, "0").toUpperCase()}

PARTIES INVOLVED:
- Poster/Artisan: ${poster.userName}
- Selected Agent: ${agent.userName} (License No: ${agentDp?.licenseNumber || "N/A"})

CARGO UNDER SPECIFICATION:
- Description: ${job.itemTitle} (Category: ${job.itemType.toUpperCase()})
- Packaging notes: ${job.itemDescription}

TERMS OF RESPONSIBILITIES:
1. ROUTE SUMMARY: Scheduled departure from "${job.locations?.find((l) => l.locationType === "pickup")?.address || "Origin"}" reaching destination "${job.locations?.find((l) => l.locationType === "delivery")?.address || "Destination"}" within ${job.estimatedDays} days.
2. DISPATCH FEES: Total cargo freight fee of ${finalProposedPrice} ETB/USD secured in Hachaaluu Protocols system escrow.
3. PHYSICAL HARM Clause: Under verified damage of fragile materials, the Delivery Agent holds a firm liability of: "${job.contractTerms?.liability || "50%"}".
4. ABSENT CONTACT CLAUSE: If the consignee is unreachable at target location, the agent MUST immediately execute the designated contingency:
   ==> "${job.contractTerms?.unreachablePlan || "Hold at local hub"}"
5. GOVERNING CODES: Handled under standard Hachaaluu Protocols Global artisan logistics ruleset.
      `.trim();
    }

  return contractText;
}

async function assignAgentToJob(jobId, agentId, finalProposedPrice) {
  const agentIdNum = Number(extractAgentId(agentId) || agentId);

  const agent = await prisma.user.findUnique({
    where: { id: agentIdNum },
    include: { deliveryProfile: true },
  });
  if (!agent || agent.role !== "delivery_agent") {
    const err = new Error("Delivery agent not found.");
    err.statusCode = 404;
    throw err;
  }

  const poster = await prisma.user.findUnique({ where: { id: job.postedById } });

  const price = finalProposedPrice || job.payout;

  // Reject other applicants, accept the selected one
  await prisma.deliveryJobApplicant.updateMany({
    where: { deliveryJobId: job.id },
    data: { status: "rejected" },
  });
  await prisma.deliveryJobApplicant.updateMany({
    where: { deliveryJobId: job.id, agentId: agentIdNum },
    data: { status: "accepted" },
  });

  // Generate contract text
  const contractText = await generateContractText(job, poster, agent, price);

  // Create tracking log entry
  const pickupLocation = job.locations?.find((l) => l.locationType === "pickup");

  const updatedJob = await prisma.deliveryJob.update({
    where: { id: job.id },
    data: {
      selectedAgentId: agentIdNum,
      status: "accepted",
      acceptedAt: new Date(),
      contractContent: contractText,
      trackingLogs: {
        create: {
          status: "accepted",
          note: "Bilateral contract draft established. Awaiting digital signatures.",
          location: pickupLocation?.address || "Origin",
          updatedBy: "system",
        },
      },
    },
  });

  // Sync with SubOrder if order_delivery
  if (job.jobType === "order_delivery" && job.orderId && job.subOrderId) {
    const order = await prisma.order.findUnique({ where: { id: job.orderId } });
    if (order) {
      const subOrder = await prisma.subOrder.findUnique({ where: { id: job.subOrderId } });
      if (subOrder) {
        await prisma.subOrder.update({
          where: { id: subOrder.id },
          data: {
            status: SUB_ORDER_STATUS_FROM_JOB.accepted,
            deliveryAgentId: agentIdNum,
          },
        });

        // Create tracking entry for the sub-order
        const existingTracking = await prisma.subOrderTracking.findUnique({
          where: { subOrderId: subOrder.id },
        });
        if (existingTracking) {
          await prisma.trackingStatusEntry.create({
            data: {
              subOrderTrackingId: existingTracking.id,
              status: "accepted",
              note: `Agent ${agent.userName} assigned to this delivery.`,
            },
          });
        }
      }
    }

    // Add agent to order conversation
    try {
      const conversation = await prisma.conversation.findUnique({
        where: { key: `order:${job.orderId}:${job.subOrderId}` },
        include: { participants: true },
      });
      if (conversation) {
        const alreadyIn = conversation.participants.some((p) => p.userId === agentIdNum);
        if (!alreadyIn) {
          await prisma.conversationParticipant.create({
            data: { conversationId: conversation.id, userId: agentIdNum, role: "delivery_agent" },
          });
          emitToParticipants(conversation, "conversation:updated", {
            conversationId: conversation.id,
            lastMessage: conversation.lastMessage,
            lastMessageAt: conversation.lastMessageAt,
          });
        }
      }
    } catch (convErr) {
      console.error("[assignAgentToJob] participant attach failed:", convErr.message);
    }
  }

  const finalJob = await prisma.deliveryJob.findUnique({
    where: { id: job.id },
    include: { locations: true, applicants: true, contractTerms: true, signatures: true },
  });

  notifyAgentOfSelection(agent, finalJob);

  try {
    emitToAll("job:taken", {
      id: job.id,
      selectedAgentId: agentIdNum,
    });
  } catch (broadcastErr) {
    console.error("[assignAgentToJob] job:taken broadcast failed:", broadcastErr.message);
  }

  return finalJob;
}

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

    let jobType = "direct_job";
    let orderIdNum = null;
    let subOrderIdNum = null;
    let orderSnapshotData = null;

    if (orderId && subOrderId) {
      const order = await prisma.order.findUnique({ where: { id: Number(orderId) } });
      if (!order) {
        return res.status(404).json({ success: false, message: "Linked order not found." });
      }
      const shop = await prisma.shop.findFirst({ where: { sellerId: Number(req.user.id) } });
      if (!shop) {
        return res.status(403).json({ success: false, message: "Only the order's seller can dispatch it." });
      }
      const sub = await prisma.subOrder.findUnique({ where: { id: Number(subOrderId) } });
      if (!sub || sub.orderId !== order.id || sub.shopId !== shop.id) {
        return res.status(404).json({ success: false, message: "Sub-order not found." });
      }

      // Block double-posting
      const dup = await prisma.deliveryJob.findFirst({
        where: {
          subOrderId: sub.id,
          status: { not: "cancelled" },
        },
        select: { id: true, status: true },
      });
      if (dup) {
        return res.status(409).json({
          success: false,
          message: "A dispatch is already active for this order.",
        });
      }

      orderIdNum = order.id;
      subOrderIdNum = sub.id;
      jobType = "order_delivery";

      const items = await prisma.subOrderItem.findMany({
        where: { subOrderId: sub.id },
      });
      const itemCount = items.reduce((sum, it) => sum + (it.quantity || 1), 0);
      const grossValue = items.reduce((sum, it) => sum + (Number(it.price) || 0) * (it.quantity || 1), 0);

      let buyerName = "";
      try {
        const buyer = await prisma.user.findUnique({
          where: { id: order.userId },
          select: { userName: true },
        });
        buyerName = buyer?.userName || "";
      } catch (_) { /* best-effort */ }

      // Fetch order address
      const orderAddress = await prisma.orderAddress.findUnique({ where: { orderId: order.id } });

      orderSnapshotData = {
        itemCount,
        grossValue,
        buyerCity: orderAddress?.city || "",
        buyerName,
        items: items.map((it) => ({
          productId: it.productId,
          title: it.title,
          image: it.image,
          price: Number(it.price) || 0,
          quantity: it.quantity || 1,
        })),
      };
    }

    const job = await prisma.deliveryJob.create({
      data: {
        postedById: Number(req.user.id),
        posterType: req.user.role === "seller" ? "seller" : "user",
        jobType,
        orderId: orderIdNum,
        subOrderId: subOrderIdNum,
        itemTitle,
        itemType: itemType || "general",
        itemDescription: itemDescription || "",
        distanceKm: Number(distanceKm) || Math.floor(Math.random() * 50) + 5,
        payout: Number(payout) || Math.floor(Math.random() * 500) + 150,
        payoutMethod: payoutMethod || "cod",
        requiredVehicleType: requiredVehicleType || determineVehicleType(weightCapacity),
        weightCapacity: Number(weightCapacity) || 0,
        riskLevel: riskLevel || "low",
        insuranceRequired: insuranceRequired || false,
        estimatedDays: Number(estimatedDays) || 1,
        deliveryWindow: deliveryWindow || undefined,
        status: "posted",
        // Nested creates for related tables
        locations: {
          create: [
            {
              locationType: "pickup",
              address: pickupLocation.address || undefined,
              city: pickupLocation.city || undefined,
              lat: pickupLocation.lat || undefined,
              lng: pickupLocation.lng || undefined,
            },
            {
              locationType: "delivery",
              address: deliveryLocation.address || undefined,
              city: deliveryLocation.city || undefined,
              lat: deliveryLocation.lat || undefined,
              lng: deliveryLocation.lng || undefined,
            },
          ],
        },
        contractTerms: {
          create: {
            liability: contractTerms?.liability || `${agentLiabilityPercent || 50}% liability on damage`,
            agentLiabilityPercent: agentLiabilityPercent || 50,
            unreachablePlan: unreachableReceiverPlan || contractTerms?.unreachablePlan || "Hold at local hub",
            customsHandling: contractTerms?.customsHandling || "",
            pickupDeadline: contractTerms?.pickupDeadline ? new Date(contractTerms.pickupDeadline) : undefined,
            deliveryDeadline: contractTerms?.deliveryDeadline ? new Date(contractTerms.deliveryDeadline) : undefined,
          },
        },
        signatures: {
          create: {},
        },
        trackingLogs: {
          create: {
            status: "posted",
            note: jobType === "order_delivery"
              ? "Sub-order dispatch posted to courier network."
              : "Direct cargo delivery job posted on marketplace.",
            location: pickupLocation.address || "Origin",
            updatedBy: "poster",
          },
        },
      },
      include: { locations: true, contractTerms: true, signatures: true, trackingLogs: true },
    });

    // Create snapshot if order_delivery
    if (orderSnapshotData) {
      await prisma.deliveryJobSnapshot.create({
        data: {
          deliveryJobId: job.id,
          itemCount: orderSnapshotData.itemCount,
          grossValue: orderSnapshotData.grossValue,
          buyerCity: orderSnapshotData.buyerCity,
          buyerName: orderSnapshotData.buyerName,
          items: {
            create: orderSnapshotData.items.map((it) => ({
              productId: it.productId,
              title: it.title,
              image: it.image,
              price: it.price,
              quantity: it.quantity,
            })),
          },
        },
      });
    }

    try {
      emitToAll("job:new", {
        id: job.id,
        itemTitle: job.itemTitle,
        itemType: job.itemType,
        status: job.status,
        postedAt: job.postedAt,
        locations: job.locations,
        payout: job.payout,
        estimatedDays: job.estimatedDays,
        jobType: job.jobType,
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

const getMyPostedJobs = async (req, res) => {
  try {
    const jobs = await prisma.deliveryJob.findMany({
      where: { postedById: Number(req.user.id) },
      orderBy: { createdAt: "desc" },
      include: {
        applicants: {
          include: {
            agent: { select: { id: true, userName: true, email: true } },
          },
        },
        locations: true,
      },
    });

    res.status(200).json({ success: true, data: jobs });
  } catch (e) {
    console.error("[getMyPostedJobs]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const getJobDetails = async (req, res) => {
  try {
    const job = await prisma.deliveryJob.findUnique({
      where: { id: Number(req.params.jobId) },
      include: {
        postedBy: { select: { id: true, userName: true, email: true } },
        selectedAgent: { select: { id: true, userName: true, email: true } },
        applicants: {
          include: {
            agent: { select: { id: true, userName: true, email: true } },
          },
        },
        locations: true,
        contractTerms: true,
        signatures: true,
        snapshot: { include: { items: true } },
        trackingLogs: { orderBy: { timestamp: "desc" } },
      },
    });

    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    res.status(200).json({ success: true, data: job });
  } catch (e) {
    console.error("[getJobDetails]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const selectAgentForJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const agentId = extractAgentId(req.body.agentId);
    if (!agentId) {
      return res.status(400).json({ success: false, message: "agentId is required." });
    }

    const job = await prisma.deliveryJob.findUnique({
      where: { id: Number(jobId) },
      include: { applicants: true },
    });
    if (!job) return res.status(404).json({ success: false, message: "Job not found." });
    if (job.postedById !== Number(req.user.id)) {
      return res.status(403).json({ success: false, message: "Only the poster can assign this job." });
    }
    if (job.status !== "posted") {
      return res.status(400).json({ success: false, message: "Job is already assigned or cancelled." });
    }

    const applicant = job.applicants.find((a) => a.agentId === Number(agentId));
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

const inviteAgentForJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const agentId = extractAgentId(req.body.agentId);
    if (!agentId) {
      return res.status(400).json({ success: false, message: "agentId is required." });
    }

    const job = await prisma.deliveryJob.findUnique({
      where: { id: Number(jobId) },
      include: { applicants: true },
    });
    if (!job) return res.status(404).json({ success: false, message: "Job not found." });
    if (job.postedById !== Number(req.user.id)) {
      return res.status(403).json({ success: false, message: "Only the poster can invite an agent." });
    }
    if (job.status !== "posted") {
      return res.status(400).json({ success: false, message: "Job is already assigned or cancelled." });
    }

    const agent = await prisma.user.findUnique({ where: { id: Number(agentId) } });
    if (!agent || agent.role !== "delivery_agent") {
      return res.status(404).json({ success: false, message: "Delivery agent not found." });
    }

    // Record the invite as an applicant if not already present
    const alreadyApplied = job.applicants.some((a) => a.agentId === Number(agentId));
    if (!alreadyApplied) {
      await prisma.deliveryJobApplicant.create({
        data: {
          deliveryJobId: job.id,
          agentId: Number(agentId),
          proposedPrice: job.payout,
          proposalText: "Direct invitation from poster.",
          message: "Direct invitation from poster.",
          status: "applied",
        },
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

const cancelJob = async (req, res) => {
  try {
    const job = await prisma.deliveryJob.findUnique({
      where: { id: Number(req.params.jobId) },
      include: { locations: true },
    });
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (job.postedById !== Number(req.user.id)) {
      return res.status(403).json({ success: false, message: "Unauthorized action." });
    }

    if (job.status !== "posted") {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel — job is '${job.status}'. Only posted jobs may be cancelled.`,
      });
    }

    const pickupLocation = job.locations.find((l) => l.locationType === "pickup");

    await prisma.deliveryJob.update({
      where: { id: job.id },
      data: {
        status: "cancelled",
        trackingLogs: {
          create: {
            status: "cancelled",
            note: "Job deleted/cancelled by poster.",
            location: pickupLocation?.address || "Origin",
            updatedBy: "poster",
          },
        },
      },
    });

    try {
      emitToAll("job:taken", {
        id: job.id,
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

async function postAgentHandoffCard(job) {
  const agent = await prisma.user.findUnique({
    where: { id: job.selectedAgentId },
    select: {
      id: true,
      userName: true,
      email: true,
      profilePhoto: true,
      deliveryProfile: { select: { phone: true, vehicleType: true, licenseNumber: true } },
    },
  });
  if (!agent) return;

  const conversation = await prisma.conversation.findUnique({
    where: { key: `order:${job.orderId}:${job.subOrderId}` },
    include: { participants: true },
  });
  if (!conversation) return;

  const agentIdStr = String(job.selectedAgentId);
  const alreadyIn = conversation.participants.some((p) => String(p.userId) === agentIdStr);
  if (!alreadyIn) {
    await prisma.conversationParticipant.create({
      data: { conversationId: conversation.id, userId: job.selectedAgentId, role: "delivery_agent" },
    });
  }

  const dp = agent.deliveryProfile;
  const cardData = {
    kind: "agent-handoff",
    jobId: job.id,
    contractRef: `SG-CONT-${String(job.id).padStart(8, "0").toUpperCase()}`,
    agentId: agentIdStr,
    agentName: agent.userName || "Delivery agent",
    agentPhoto: agent.profilePhoto || "",
    agentEmail: agent.email || "",
    agentPhone: dp?.phone || "",
    vehicleType: dp?.vehicleType || job.requiredVehicleType || "",
    licenseNumber: dp?.licenseNumber || "",
    pickupAddress: job.locations?.find((l) => l.locationType === "pickup")?.address || "",
    deliveryAddress: job.locations?.find((l) => l.locationType === "delivery")?.address || "",
    estimatedDays: job.estimatedDays || null,
    unreachablePlan: "Hold at local hub",
  };

  const message = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderId: job.selectedAgentId,
      senderName: agent.userName || "Delivery agent",
      senderRole: "delivery_agent",
      type: "order",
      text: "",
      cardData,
      readBy: { create: [{ userId: job.selectedAgentId }] },
    },
  });

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      lastMessage: "🚚 Delivery agent assigned",
      lastMessageAt: message.createdAt,
    },
  });

  emitMessage(conversation, message);
}

const signContract = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { signature } = req.body;
    const userId = Number(req.user.id);

    const job = await prisma.deliveryJob.findUnique({
      where: { id: Number(jobId) },
      include: { signatures: true, locations: true },
    });
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (!job.contractContent) {
      return res.status(400).json({ success: false, message: "No contract has been generated for this job yet." });
    }

    const isPoster = job.postedById === userId;
    const isAgent = job.selectedAgentId === userId;

    if (!isPoster && !isAgent) {
      return res.status(403).json({ success: false, message: "You are not a party to this contract." });
    }

    const now = new Date();
    const sigValue = signature || `${req.user.userName || "Party"} (e-signed ${now.toISOString()})`;

    if (isPoster) {
      if (job.contractSignedByPoster) {
        return res.status(400).json({ success: false, message: "You have already signed this contract." });
      }
      await prisma.deliveryJob.update({
        where: { id: job.id },
        data: { contractSignedByPoster: true },
      });
      if (job.signatures) {
        await prisma.deliveryJobSignatures.update({
          where: { id: job.signatures.id },
          data: { posterSignature: sigValue, signedAtPoster: now },
        });
      }
    } else {
      if (job.contractSignedByAgent) {
        return res.status(400).json({ success: false, message: "You have already signed this contract." });
      }
      await prisma.deliveryJob.update({
        where: { id: job.id },
        data: { contractSignedByAgent: true },
      });
      if (job.signatures) {
        await prisma.deliveryJobSignatures.update({
          where: { id: job.signatures.id },
          data: { agentSignature: sigValue, signedAtAgent: now },
        });
      }
    }

    const bothSigned = (isPoster ? true : job.contractSignedByPoster) && (isAgent ? true : job.contractSignedByAgent);

    const pickupLocation = job.locations.find((l) => l.locationType === "pickup");

    await prisma.deliveryJobTrackingLog.create({
      data: {
        deliveryJobId: job.id,
        status: job.status,
        note: bothSigned
          ? "Contract fully executed — both parties have signed. Pickup may begin."
          : `Contract signed by ${isPoster ? "poster" : "agent"}. Awaiting counter-signature.`,
        location: pickupLocation?.address || "Origin",
        updatedBy: isPoster ? "poster" : "agent",
      },
    });

    // Post handoff card if both signed
    if (bothSigned && job.jobType === "order_delivery" && job.orderId && job.subOrderId) {
      try {
        const freshJob = await prisma.deliveryJob.findUnique({
          where: { id: job.id },
          include: { locations: true },
        });
        await postAgentHandoffCard(freshJob);
      } catch (handoffErr) {
        console.error("[signContract] Failed to post handoff card:", handoffErr);
      }
    }

    const updatedJob = await prisma.deliveryJob.findUnique({
      where: { id: job.id },
      include: { signatures: true, locations: true, trackingLogs: { orderBy: { timestamp: "desc" }, take: 1 } },
    });

    res.status(200).json({
      success: true,
      message: bothSigned ? "Contract fully executed." : "Signature recorded.",
      data: updatedJob,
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
  SUB_ORDER_STATUS_FROM_JOB,
};
