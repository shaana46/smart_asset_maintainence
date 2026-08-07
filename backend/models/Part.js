const mongoose = require("mongoose");

const partSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    sku: { type: String, required: true, unique: true },
    quantityAvailable: { type: Number, default: 0 },
    quantityReserved: { type: Number, default: 0 },
    supplier: { type: String },
    warrantyRef: { type: String },
    warehouseLocation: { type: String },
    version: { type: Number, default: 0 }, // optimistic concurrency for frequently-edited stock counts
  },
  { timestamps: true }
);

partSchema.index({ sku: 1 });

module.exports = mongoose.model("Part", partSchema);
