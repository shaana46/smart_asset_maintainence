// Generic request-validation middleware built on Zod schemas.
function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Request body failed validation",
          details: result.error.flatten(),
        },
      });
    }
    req.body = result.data;
    next();
  };
}

module.exports = { validateBody };
