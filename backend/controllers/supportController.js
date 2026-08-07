const SupportTicket = require("../models/SupportTicket");

async function createTicket(req, res) {
  const ticket = await SupportTicket.create({ ...req.body, raisedBy: req.user._id });
  res.status(201).json({ ticket });
}

async function listTickets(req, res) {
  const { status, mine } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (mine === "true") filter.raisedBy = req.user._id;
  const items = await SupportTicket.find(filter).sort({ createdAt: -1 }).populate("raisedBy", "name").populate("assignedTo", "name");
  res.json({ items });
}

async function addComment(req, res) {
  const { text } = req.body;
  const ticket = await SupportTicket.findByIdAndUpdate(
    req.params.id,
    { $push: { comments: { author: req.user._id, text } } },
    { new: true }
  );
  if (!ticket) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Ticket not found" } });
  res.json({ ticket });
}

async function updateTicketStatus(req, res) {
  const { status, assignedTo } = req.body;
  const update = {};
  if (status) update.status = status;
  if (assignedTo) update.assignedTo = assignedTo;
  const ticket = await SupportTicket.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!ticket) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Ticket not found" } });
  res.json({ ticket });
}

module.exports = { createTicket, listTickets, addComment, updateTicketStatus };
