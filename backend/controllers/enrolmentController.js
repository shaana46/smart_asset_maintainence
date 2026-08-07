const Enrolment = require("../models/Enrolment");
const Certificate = require("../models/Certificate");
const { recordAudit } = require("../utils/audit");

async function enrol(req, res) {
  const { courseId } = req.body;
  try {
    const enrolment = await Enrolment.create({ learner: req.user._id, course: courseId });
    await recordAudit({ actor: req.user._id, action: "create", entityType: "Enrolment", entityId: enrolment._id });
    res.status(201).json({ enrolment });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: { code: "CONFLICT", message: "Already enrolled in this course" } });
    }
    throw err;
  }
}

async function myEnrolments(req, res) {
  const items = await Enrolment.find({ learner: req.user._id }).populate("course", "title category level");
  res.json({ items });
}

async function updateProgress(req, res) {
  const { lessonId, progressPercent } = req.body;
  const enrolment = await Enrolment.findOne({ _id: req.params.id, learner: req.user._id });
  if (!enrolment) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Enrolment not found" } });

  if (lessonId && !enrolment.completedLessonIds.some((id) => String(id) === String(lessonId))) {
    enrolment.completedLessonIds.push(lessonId);
  }
  if (progressPercent != null) enrolment.progressPercent = Math.max(enrolment.progressPercent, progressPercent);

  if (enrolment.progressPercent >= 100 && enrolment.status !== "completed") {
    enrolment.status = "completed";
    enrolment.completedAt = new Date();
    await Certificate.findOneAndUpdate(
      { learner: enrolment.learner, course: enrolment.course },
      { learner: enrolment.learner, course: enrolment.course, issuedAt: new Date() },
      { upsert: true }
    );
  }

  await enrolment.save();
  res.json({ enrolment });
}

module.exports = { enrol, myEnrolments, updateProgress };
