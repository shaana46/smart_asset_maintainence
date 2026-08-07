const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    options: [{ type: String }],
    correctOptionIndex: { type: Number, required: true },
  },
  { _id: true }
);

const assessmentSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    title: { type: String, required: true },
    passingScorePercent: { type: Number, default: 60 },
    questions: [questionSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Assessment", assessmentSchema);
