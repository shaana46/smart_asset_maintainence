const mongoose = require("mongoose");

const lessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    contentRef: { type: String }, // storage reference (video infra / content system asset)
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String },
    category: { type: String },
    level: { type: String, enum: ["beginner", "intermediate", "advanced"], default: "beginner" },
    contentTeam: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    lessons: [lessonSchema],
    published: { type: Boolean, default: false },
    enterpriseOnly: { type: Boolean, default: false },
    organisation: { type: mongoose.Schema.Types.ObjectId, ref: "Organisation" },
  },
  { timestamps: true }
);

courseSchema.index({ title: "text", description: "text", category: 1 });
courseSchema.index({ published: 1 });

module.exports = mongoose.model("Course", courseSchema);
