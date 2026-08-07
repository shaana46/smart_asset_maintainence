const Asset = require("../models/Asset");
const WorkOrder = require("../models/WorkOrder");
const AIRun = require("../models/AIRun");
const Course = require("../models/Course");
const Enrolment = require("../models/Enrolment");
const SupportTicket = require("../models/SupportTicket");

// Returns different slices depending on the caller's roles, so nobody sees
// data outside their permission scope in the aggregated view either.
async function getDashboard(req, res) {
  const roles = req.user.roles;
  const result = {};

  const canSeeAssetOps = roles.some((r) => ["maintenance_admin", "operations_manager", "platform_manager", "technician"].includes(r));
  const canSeeLmsOps = roles.some((r) => ["platform_manager", "content_team", "instructor", "enterprise_client"].includes(r));

  if (canSeeAssetOps) {
    const [byStatus, byCriticality, openWorkOrders, pendingAIReviews, recentDowntimeCount] = await Promise.all([
      Asset.aggregate([{ $match: { isDeleted: false } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
      Asset.aggregate([{ $match: { isDeleted: false } }, { $group: { _id: "$criticality", count: { $sum: 1 } } }]),
      WorkOrder.countDocuments({ status: { $nin: ["closed", "cancelled"] } }),
      AIRun.countDocuments({ status: "pending_review" }),
      WorkOrder.countDocuments({ status: "closed", updatedAt: { $gte: new Date(Date.now() - 30 * 24 * 3600 * 1000) } }),
    ]);
    result.assetOps = { byStatus, byCriticality, openWorkOrders, pendingAIReviews, workOrdersClosedLast30Days: recentDowntimeCount };
  }

  if (canSeeLmsOps) {
    const [publishedCourses, activeEnrolments, completedEnrolments, openTickets] = await Promise.all([
      Course.countDocuments({ published: true }),
      Enrolment.countDocuments({ status: "active" }),
      Enrolment.countDocuments({ status: "completed" }),
      SupportTicket.countDocuments({ status: { $in: ["open", "in_progress"] } }),
    ]);
    result.lmsOps = { publishedCourses, activeEnrolments, completedEnrolments, openTickets };
  }

  if (roles.includes("learner")) {
    const myEnrolments = await Enrolment.countDocuments({ learner: req.user._id, status: "active" });
    result.learner = { myActiveEnrolments: myEnrolments };
  }

  if (roles.includes("technician")) {
    const myWorkOrders = await WorkOrder.countDocuments({ assignedTechnician: req.user._id, status: { $nin: ["closed", "cancelled"] } });
    result.technician = { myOpenWorkOrders: myWorkOrders };
  }

  res.json(result);
}

module.exports = { getDashboard };
