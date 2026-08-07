const Assessment = require("../models/Assessment");
const AssessmentAttempt = require("../models/AssessmentAttempt");

async function getAssessment(req, res) {
  // Strip correct answers before sending to a learner.
  const assessment = await Assessment.findById(req.params.id).lean();
  if (!assessment) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Assessment not found" } });
  const isLearner = req.user.roles.includes("learner") && !req.user.roles.some((r) => ["instructor", "content_team"].includes(r));
  if (isLearner) {
    assessment.questions = assessment.questions.map(({ correctOptionIndex, ...q }) => q);
  }
  res.json({ assessment });
}

async function submitAttempt(req, res) {
  const { answers } = req.body; // [{questionId, selectedOptionIndex}]
  const assessment = await Assessment.findById(req.params.id);
  if (!assessment) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Assessment not found" } });

  let correctCount = 0;
  for (const q of assessment.questions) {
    const given = answers.find((a) => String(a.questionId) === String(q._id));
    if (given && given.selectedOptionIndex === q.correctOptionIndex) correctCount += 1;
  }
  const scorePercent = Math.round((correctCount / assessment.questions.length) * 100);
  const passed = scorePercent >= assessment.passingScorePercent;

  const attempt = await AssessmentAttempt.create({
    assessment: assessment._id,
    learner: req.user._id,
    answers,
    scorePercent,
    passed,
  });

  res.status(201).json({ attempt });
}

module.exports = { getAssessment, submitAttempt };
