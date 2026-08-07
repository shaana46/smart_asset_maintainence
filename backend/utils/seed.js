require("dotenv").config();
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");

const User = require("../models/User");
const Organisation = require("../models/Organisation");
const Asset = require("../models/Asset");
const Telemetry = require("../models/Telemetry");
const Inspection = require("../models/Inspection");
const WorkOrder = require("../models/WorkOrder");
const Part = require("../models/Part");
const Course = require("../models/Course");
const Enrolment = require("../models/Enrolment");
const Assessment = require("../models/Assessment");
const SupportTicket = require("../models/SupportTicket");

const DEMO_PASSWORD = "Password123!";

async function seed() {
  await connectDB();
  console.log("[seed] clearing existing demo collections...");
  await Promise.all([
    User.deleteMany({}),
    Organisation.deleteMany({}),
    Asset.deleteMany({}),
    Telemetry.deleteMany({}),
    Inspection.deleteMany({}),
    WorkOrder.deleteMany({}),
    Part.deleteMany({}),
    Course.deleteMany({}),
    Enrolment.deleteMany({}),
    Assessment.deleteMany({}),
    SupportTicket.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const org = await Organisation.create({ name: "NovaLearn EdTech", type: "platform_internal" });
  const enterpriseOrg = await Organisation.create({ name: "Acme Corp Training", type: "enterprise_client" });

  console.log("[seed] creating users across all 10 roles...");
  const users = {};
  const userDefs = [
    { key: "platformManager", name: "Priya Manager", roles: ["platform_manager"] },
    { key: "maintenanceAdmin", name: "Arjun Admin", roles: ["maintenance_admin"] },
    { key: "opsManager", name: "Neha Ops", roles: ["operations_manager"] },
    { key: "technician1", name: "Ravi Technician", roles: ["technician"], skills: ["backend_engineer", "media_infra_engineer"] },
    { key: "technician2", name: "Kavya Technician", roles: ["technician"], skills: ["mobile_engineer", "support_ops"] },
    { key: "vendor", name: "Global Parts Vendor", roles: ["vendor"] },
    { key: "instructor", name: "Dr. Anand Rao", roles: ["instructor"] },
    { key: "contentTeam", name: "Meera Content", roles: ["content_team"] },
    { key: "mentor", name: "Sanjay Mentor", roles: ["mentor"] },
    { key: "enterpriseClient", name: "Acme HR Lead", roles: ["enterprise_client"], organisation: enterpriseOrg._id },
    { key: "learner1", name: "Sana Learner", roles: ["learner"] },
    { key: "learner2", name: "Vikram Learner", roles: ["learner"] },
  ];

  for (const def of userDefs) {
    users[def.key] = await User.create({
      name: def.name,
      email: `${def.key.toLowerCase()}@demo.novalearn.com`,
      passwordHash,
      roles: def.roles,
      skills: def.skills || [],
      organisation: def.organisation || org._id,
    });
  }

  console.log("[seed] creating assets across all asset types...");
  const assetDefs = [
    { name: "Learner Web App (Prod)", assetType: "web_platform", criticality: "critical", location: "AWS ap-south-1" },
    { name: "Mobile App - Android", assetType: "mobile_platform", criticality: "high", location: "Play Store / CDN" },
    { name: "Mobile App - iOS", assetType: "mobile_platform", criticality: "high", location: "App Store / CDN" },
    { name: "Content Delivery System", assetType: "content_system", criticality: "high", location: "CDN edge - Mumbai" },
    { name: "Video Streaming Infra", assetType: "video_infrastructure", criticality: "critical", location: "AWS ap-south-1" },
    { name: "Live Class Video Gateway", assetType: "video_infrastructure", criticality: "high", location: "AWS ap-south-1" },
    { name: "Assessment Engine", assetType: "assessment_engine", criticality: "critical", location: "AWS ap-south-1" },
    { name: "Support Ticketing Tool", assetType: "support_tool", criticality: "medium", location: "AWS ap-south-1" },
  ];

  const assets = [];
  for (const def of assetDefs) {
    const asset = await Asset.create({
      ...def,
      owner: users.maintenanceAdmin._id,
      organisation: org._id,
      runtimeHours: Math.floor(Math.random() * 8000) + 500,
      warrantyExpiry: new Date(Date.now() + 180 * 24 * 3600 * 1000),
      purchaseDate: new Date(Date.now() - 400 * 24 * 3600 * 1000),
      sparePartStatus: "available",
    });
    assets.push(asset);
  }

  console.log("[seed] generating telemetry (some healthy, some degraded)...");
  const metrics = ["error_rate", "latency_ms", "cpu_pct", "uptime_pct"];
  for (const [idx, asset] of assets.entries()) {
    const isDegraded = idx % 3 === 0; // make roughly a third of assets show risk signals
    for (const metric of metrics) {
      let value;
      if (metric === "error_rate") value = isDegraded ? 3.2 + Math.random() * 2 : Math.random() * 1.2;
      if (metric === "latency_ms") value = isDegraded ? 900 + Math.random() * 300 : 200 + Math.random() * 300;
      if (metric === "cpu_pct") value = isDegraded ? 88 + Math.random() * 10 : 40 + Math.random() * 30;
      if (metric === "uptime_pct") value = isDegraded ? 97 + Math.random() * 1.5 : 99.5 + Math.random() * 0.5;
      await Telemetry.create({ asset: asset._id, metric, value: Number(value.toFixed(2)), source: "simulated" });
    }
  }

  console.log("[seed] creating inspections...");
  for (const [idx, asset] of assets.entries()) {
    await Inspection.create({
      asset: asset._id,
      inspector: users.technician1._id,
      checklist: [
        { item: "Uptime within SLA", status: idx % 3 === 0 ? "fail" : "pass" },
        { item: "Error logs reviewed", status: "pass" },
        { item: "Backup verified", status: "pass" },
      ],
      findings: idx % 3 === 0 ? `${asset.name} showed elevated error rate and latency during peak hours; recommend review.` : `${asset.name} operating within normal parameters.`,
      result: idx % 3 === 0 ? "needs_followup" : "pass",
    });
  }

  console.log("[seed] creating parts inventory...");
  const parts = await Part.insertMany([
    { name: "Load Balancer License Renewal", sku: "LB-LIC-001", quantityAvailable: 5, supplier: "CloudVendor Inc" },
    { name: "CDN Edge Node Capacity Pack", sku: "CDN-CAP-002", quantityAvailable: 3, supplier: "Global Parts Vendor" },
    { name: "Streaming Encoder License", sku: "ENC-LIC-003", quantityAvailable: 2, supplier: "MediaTech Ltd" },
  ]);

  console.log("[seed] creating work orders...");
  await WorkOrder.create({
    asset: assets[0]._id,
    title: "Investigate elevated error rate on Learner Web App",
    description: "Error rate crossed threshold during evening peak load.",
    priority: "high",
    status: "assigned",
    requiredSkill: "backend_engineer",
    assignedTechnician: users.technician1._id,
    expectedDowntimeHours: 1,
  });
  await WorkOrder.create({
    asset: assets[4]._id,
    title: "Video infra latency spike remediation",
    description: "Streaming latency exceeded SLA for live classes.",
    priority: "urgent",
    status: "open",
    requiredSkill: "media_infra_engineer",
    expectedDowntimeHours: 2,
  });
  const closedWO = await WorkOrder.create({
    asset: assets[7]._id,
    title: "Support tool downtime - resolved",
    description: "Support ticketing tool was briefly unavailable.",
    priority: "medium",
    status: "closed",
    requiredSkill: "support_ops",
    assignedTechnician: users.technician2._id,
    actualDowntimeHours: 0.5,
    closureVerification: {
      verifiedBy: users.maintenanceAdmin._id,
      verifiedAt: new Date(),
      notes: "Restarted service after memory leak identified; added monitoring alert to catch recurrence early.",
    },
  });

  console.log("[seed] creating LMS content...");
  const course1 = await Course.create({
    title: "Full-Stack Web Development with MERN",
    description: "Build complete web applications using MongoDB, Express, React, and Node.js.",
    category: "Web Development",
    level: "intermediate",
    contentTeam: users.contentTeam._id,
    instructor: users.instructor._id,
    published: true,
    lessons: [
      { title: "Introduction to MERN", order: 1 },
      { title: "Building REST APIs with Express", order: 2 },
      { title: "React Fundamentals", order: 3 },
    ],
  });
  const course2 = await Course.create({
    title: "Data Structures & Algorithms in Java",
    description: "Core DSA concepts with hands-on Java implementation.",
    category: "Programming",
    level: "beginner",
    contentTeam: users.contentTeam._id,
    instructor: users.instructor._id,
    published: true,
    lessons: [
      { title: "Arrays and Strings", order: 1 },
      { title: "Recursion and Backtracking", order: 2 },
    ],
  });

  await Enrolment.create({ learner: users.learner1._id, course: course1._id, progressPercent: 40 });
  await Enrolment.create({ learner: users.learner2._id, course: course2._id, progressPercent: 100, status: "completed", completedAt: new Date() });

  await Assessment.create({
    course: course1._id,
    title: "MERN Basics Quiz",
    passingScorePercent: 60,
    questions: [
      { text: "Which database does MERN use?", options: ["MySQL", "MongoDB", "PostgreSQL", "SQLite"], correctOptionIndex: 1 },
      { text: "What does the 'E' in MERN stand for?", options: ["Express", "Ember", "Electron", "Elastic"], correctOptionIndex: 0 },
    ],
  });

  console.log("[seed] creating a support ticket...");
  await SupportTicket.create({
    raisedBy: users.learner1._id,
    subject: "Video not loading in Lesson 2",
    description: "The lecture video buffers indefinitely on Chrome.",
    category: "technical",
    status: "open",
  });

  console.log("\n[seed] Done. Demo login credentials (all use password: " + DEMO_PASSWORD + "):");
  for (const def of userDefs) {
    console.log(`  ${def.roles.join(",").padEnd(20)} ${def.key.toLowerCase()}@demo.novalearn.com`);
  }

  process.exit(0);
}

seed().catch((err) => {
  console.error("[seed] failed:", err);
  process.exit(1);
});
