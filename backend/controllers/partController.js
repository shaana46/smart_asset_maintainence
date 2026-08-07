const Part = require("../models/Part");

async function listParts(req, res) {
  const items = await Part.find().sort({ name: 1 });
  res.json({ items });
}

async function createPart(req, res) {
  const part = await Part.create(req.body);
  res.status(201).json({ part });
}

// Optimistic concurrency: caller supplies the version they last read; if it
// doesn't match the current document, someone else edited it first.
async function reservePart(req, res) {
  const { quantity, expectedVersion } = req.body;
  const part = await Part.findById(req.params.id);
  if (!part) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Part not found" } });

  if (expectedVersion != null && part.version !== expectedVersion) {
    return res.status(409).json({ error: { code: "VERSION_CONFLICT", message: "Part was modified by someone else; reload and retry" } });
  }
  if (part.quantityAvailable - part.quantityReserved < quantity) {
    return res.status(409).json({ error: { code: "INSUFFICIENT_STOCK", message: "Not enough stock available to reserve" } });
  }

  part.quantityReserved += quantity;
  part.version += 1;
  await part.save();
  res.json({ part });
}

module.exports = { listParts, createPart, reservePart };
