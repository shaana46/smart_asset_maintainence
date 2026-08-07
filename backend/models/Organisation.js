const mongoose = require("mongoose");

const organisationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    type: { type: String, enum: ["platform_internal", "enterprise_client"], default: "platform_internal" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Organisation", organisationSchema);
