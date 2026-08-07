const Notification = require("../models/Notification");

async function myNotifications(req, res) {
  const items = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ items });
}

async function markRead(req, res) {
  const notif = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true }, { new: true });
  if (!notif) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Notification not found" } });
  res.json({ notification: notif });
}

module.exports = { myNotifications, markRead };
