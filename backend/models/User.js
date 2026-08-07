const mongoose = require("mongoose");
const { ROLES } = require("../utils/constants");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    roles: {
      type: [{ type: String, enum: ROLES }],
      required: true,
      validate: (v) => Array.isArray(v) && v.length > 0,
    },
    organisation: { type: mongoose.Schema.Types.ObjectId, ref: "Organisation" },
    skills: [{ type: String }], // relevant for technicians
    status: { type: String, enum: ["active", "suspended"], default: "active" },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

userSchema.index({ organisation: 1 });

module.exports = mongoose.model("User", userSchema);
