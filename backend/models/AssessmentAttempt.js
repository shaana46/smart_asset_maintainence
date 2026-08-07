const mongoose = require("mongoose");

const assessmentAttemptSchema = new mongoose.Schema(
  {
    assessment: { type: mongoose.Schema.Types.ObjectId, ref: "Assessment", required: true },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    answers: [{ questionId: mongoose.Schema.Types.ObjectId, selectedOptionIndex: Number }],
    scorePercent: { type: Number },
    passed: { type: Boolean },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

assessmentAttemptSchema.index({ assessment: 1, learner: 1 });

module.exports = mongoose.model("AssessmentAttempt", assessmentAttemptSchema);
