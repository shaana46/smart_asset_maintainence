const MentorSession = require("../models/MentorSession");

async function requestSession(req, res) {
  const { mentorId, scheduledAt, durationMinutes } = req.body;
  const session = await MentorSession.create({ mentor: mentorId, learner: req.user._id, scheduledAt, durationMinutes });
  res.status(201).json({ session });
}

async function mySessions(req, res) {
  const asLearner = await MentorSession.find({ learner: req.user._id }).populate("mentor", "name");
  const asMentor = await MentorSession.find({ mentor: req.user._id }).populate("learner", "name");
  res.json({ asLearner, asMentor });
}

async function updateSessionStatus(req, res) {
  const { status } = req.body;
  const session = await MentorSession.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!session) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Session not found" } });
  res.json({ session });
}

module.exports = { requestSession, mySessions, updateSessionStatus };
