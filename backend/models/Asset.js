const mongoose = require("mongoose");
const { ASSET_TYPES, ASSET_CRITICALITY, ASSET_STATUS } = require("../utils/constants");

const assetSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    assetType: { type: String, enum: ASSET_TYPES, required: true },
    location: { type: String, default: "cloud" }, // e.g. "AWS ap-south-1", "Mumbai DC", "CDN edge"
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    organisation: { type: mongoose.Schema.Types.ObjectId, ref: "Organisation" },
    criticality: { type: String, enum: ASSET_CRITICALITY, default: "medium" },
    status: { type: String, enum: ASSET_STATUS, default: "operational" },
    runtimeHours: { type: Number, default: 0 },
    warrantyExpiry: { type: Date },
    purchaseDate: { type: Date },
    sparePartStatus: { type: String, enum: ["available", "low_stock", "unavailable", "not_applicable"], default: "not_applicable" },
    currentHealthScore: { type: Number, min: 0, max: 100, default: 100 }, // denormalised for dashboard speed
    currentRiskLevel: { type: String, enum: ["low", "medium", "high", "critical"], default: "low" },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

assetSchema.index({ assetType: 1, status: 1, criticality: 1 });
assetSchema.index({ organisation: 1 });
assetSchema.index({ name: "text" });

module.exports = mongoose.model("Asset", assetSchema);
