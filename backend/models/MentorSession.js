const mongoose = require("mongoose");

const mentorSessionSchema = new mongoose.Schema(
  {
    mentor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, default: 30 },
    status: { type: String, enum: ["requested", "confirmed", "completed", "cancelled"], default: "requested" },
    notes: { type: String },
  },
  { timestamps: true }
);

mentorSessionSchema.index({ mentor: 1, scheduledAt: 1 });
mentorSessionSchema.index({ learner: 1, scheduledAt: 1 });

module.exports = mongoose.model("MentorSession", mentorSessionSchema);
