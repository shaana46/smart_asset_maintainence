const { z } = require("zod");
const { ROLES, ASSET_TYPES, ASSET_CRITICALITY, WORK_ORDER_PRIORITY } = require("./constants");

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  roles: z.array(z.enum(ROLES)).min(1),
  organisation: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const createAssetSchema = z.object({
  name: z.string().min(2).max(150),
  assetType: z.enum(ASSET_TYPES),
  location: z.string().optional(),
  owner: z.string().optional(),
  criticality: z.enum(ASSET_CRITICALITY).optional(),
  warrantyExpiry: z.string().datetime().optional().or(z.string().optional()),
  purchaseDate: z.string().datetime().optional().or(z.string().optional()),
});

const createWorkOrderSchema = z.object({
  asset: z.string().min(1),
  title: z.string().min(2).max(200),
  description: z.string().optional(),
  priority: z.enum(WORK_ORDER_PRIORITY).optional(),
  requiredSkill: z.string().optional(),
  expectedDowntimeHours: z.number().nonnegative().optional(),
  idempotencyKey: z.string().optional(),
});

const telemetrySchema = z.object({
  metric: z.string().min(1),
  value: z.number(),
  unit: z.string().optional(),
  source: z.string().optional(),
});

module.exports = { registerSchema, loginSchema, createAssetSchema, createWorkOrderSchema, telemetrySchema };
