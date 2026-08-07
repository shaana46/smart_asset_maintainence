const Course = require("../models/Course");
const { recordAudit } = require("../utils/audit");

async function listCourses(req, res) {
  const { q, category, level, page = 1, limit = 20 } = req.query;
  const filter = { published: true };
  if (q) filter.$text = { $search: q };
  if (category) filter.category = category;
  if (level) filter.level = level;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const [items, total] = await Promise.all([
    Course.find(filter).skip((pageNum - 1) * limitNum).limit(limitNum).populate("instructor", "name"),
    Course.countDocuments(filter),
  ]);
  res.json({ items, page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) });
}

async function getCourse(req, res) {
  const course = await Course.findById(req.params.id).populate("instructor", "name").populate("contentTeam", "name");
  if (!course) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Course not found" } });
  res.json({ course });
}

async function createCourse(req, res) {
  const course = await Course.create({ ...req.body, contentTeam: req.user._id });
  await recordAudit({ actor: req.user._id, action: "create", entityType: "Course", entityId: course._id });
  res.status(201).json({ course });
}

async function updateCourse(req, res) {
  const course = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!course) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Course not found" } });
  await recordAudit({ actor: req.user._id, action: "update", entityType: "Course", entityId: course._id });
  res.json({ course });
}

module.exports = { listCourses, getCourse, createCourse, updateCourse };
