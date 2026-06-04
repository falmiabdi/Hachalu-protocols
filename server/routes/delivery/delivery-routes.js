const express = require("express");
const {
  authMiddleware,
  requireRole,
} = require("../../controllers/auth/auth-controller");

const {
  createJob,
  getMyPostedJobs,
  getJobDetails,
  selectAgentForJob,
  inviteAgentForJob,
  cancelJob,
  signContract,
} = require("../../controllers/delivery/post-controller");

const {
  browseJobs,
  applyForJob,
  getMyApplications,
  getMyContracts,
  updateJobStatus,
  submitDeliveryProof,
  getEarnings,
  getAgentPublicProfile,
  getMyDeliveryProfile,
  updateDeliveryProfile,
  listAgents,
} = require("../../controllers/delivery/tracking-controller");

const {
  requestBadge,
  getPendingBadges,
  reviewBadge,
} = require("../../controllers/admin/delivery-verification-controller");

const router = express.Router();

// ── MIDDLEWARE: ALL ROUTES REQUIRE AUTHENTICATION ───────────────── //
router.use(authMiddleware);

const requireDeliveryAgentRole = requireRole("delivery_agent");

// ── 1. STATIC JOB ROUTES (must precede "/jobs/:jobId") ───────────── //
// NOTE: Express matches top-down. These literal paths MUST be declared
// before the "/jobs/:jobId" param route, otherwise "browse",
// "my-posted", "my-applications" & "my-contracts" get captured as :jobId.
router.post("/jobs", createJob);
router.get("/jobs/my-posted", getMyPostedJobs);
router.get("/jobs/browse", requireDeliveryAgentRole, browseJobs);
router.get("/jobs/my-applications", requireDeliveryAgentRole, getMyApplications);
router.get("/jobs/my-contracts", requireDeliveryAgentRole, getMyContracts);

// Agent directory (for posters to invite a specific agent)
router.get("/agents", listAgents);
// Public agent profile (verification badges / rating) for posters & buyers
router.get("/agents/:agentId/public", getAgentPublicProfile);

// ── 2. PARAMETERISED JOB ROUTES ──────────────────────────────────── //
router.get("/jobs/:jobId", getJobDetails);
router.put("/jobs/:jobId/select-agent", selectAgentForJob);
router.put("/jobs/:jobId/invite", inviteAgentForJob);
router.put("/jobs/:jobId/sign", signContract);
router.delete("/jobs/:jobId", cancelJob);

// ── 3. AGENT TRANSIT ACTIONS (Delivery Agents Only) ──────────────── //
router.post("/jobs/:jobId/apply", requireDeliveryAgentRole, applyForJob);
router.put("/jobs/:jobId/status", requireDeliveryAgentRole, updateJobStatus);
router.post("/jobs/:jobId/proof", requireDeliveryAgentRole, submitDeliveryProof);
router.get("/earnings", requireDeliveryAgentRole, getEarnings);

// ── 4. AGENT PROFILE (Delivery Agents Only) ──────────────────────── //
router.get("/profile", requireDeliveryAgentRole, getMyDeliveryProfile);
router.put("/profile", requireDeliveryAgentRole, updateDeliveryProfile);

// ── 3. BADGE VERIFICATION SYSTEM ─────────────────────────────────── //
// Agents requesting badges
router.post("/verification/badge", requireDeliveryAgentRole, requestBadge);

// Admins reviewing badges (Requires admin or superadmin role)
const requireAdminRole = requireRole(["admin", "superadmin"]);
router.get("/verification/pending", requireAdminRole, getPendingBadges);
router.put("/verification/review/:agentId", requireAdminRole, reviewBadge);

module.exports = router;
