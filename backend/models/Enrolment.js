const mongoose = require("mongoose");

const enrolmentSchema = new mongoose.Schema(
  {
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    status: { type: String, enum: ["active", "completed", "dropped"], default: "active" },
    progressPercent: { type: Number, min: 0, max: 100, default: 0 },
    completedLessonIds: [{ type: mongoose.Schema.Types.ObjectId }],
    enrolledAt: { type: Date, default: Date.now },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

enrolmentSchema.index({ learner: 1, course: 1 }, { unique: true });

module.exports = mongoose.model("Enrolment", enrolmentSchema);
