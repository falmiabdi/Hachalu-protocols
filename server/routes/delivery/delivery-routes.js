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
  cancelJob,
} = require("../../controllers/delivery/post-controller");

const {
  browseJobs,
  applyForJob,
  getMyApplications,
  getMyContracts,
  updateJobStatus,
  submitDeliveryProof,
  getEarnings,
} = require("../../controllers/delivery/tracking-controller");

const {
  requestBadge,
  getPendingBadges,
  reviewBadge,
} = require("../../controllers/admin/delivery-verification-controller");

const router = express.Router();

// ── MIDDLEWARE: ALL ROUTES REQUIRE AUTHENTICATION ───────────────── //
router.use(authMiddleware);

// ── 1. JOB POSTING & POSTER ACTIONS (Sellers / Users) ────────────── //
// Posting jobs & listing own posted jobs (open to any authenticated user/seller)
router.post("/jobs", createJob);
router.get("/jobs/my-posted", getMyPostedJobs);
router.get("/jobs/:jobId", getJobDetails);
router.put("/jobs/:jobId/select-agent", selectAgentForJob);
router.delete("/jobs/:jobId", cancelJob);

// ── 2. AGENT MARKETPLACE & TRANSIT (Delivery Agents Only) ────────── //
// Agent verification checks (can enforce badge checks here if needed)
const requireDeliveryAgentRole = requireRole("delivery_agent");

// Browse jobs, apply, manage applications & active contracts
router.get("/jobs/browse", requireDeliveryAgentRole, browseJobs);
router.post("/jobs/:jobId/apply", requireDeliveryAgentRole, applyForJob);
router.get("/jobs/my-applications", requireDeliveryAgentRole, getMyApplications);
router.get("/jobs/my-contracts", requireDeliveryAgentRole, getMyContracts);
router.put("/jobs/:jobId/status", requireDeliveryAgentRole, updateJobStatus);
router.post("/jobs/:jobId/proof", requireDeliveryAgentRole, submitDeliveryProof);
router.get("/earnings", requireDeliveryAgentRole, getEarnings);

// ── 3. BADGE VERIFICATION SYSTEM ─────────────────────────────────── //
// Agents requesting badges
router.post("/verification/badge", requireDeliveryAgentRole, requestBadge);

// Admins reviewing badges (Requires admin or superadmin role)
const requireAdminRole = requireRole(["admin", "superadmin"]);
router.get("/verification/pending", requireAdminRole, getPendingBadges);
router.put("/verification/review/:agentId", requireAdminRole, reviewBadge);

module.exports = router;
