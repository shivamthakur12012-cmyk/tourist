const { AppError } = require('./errorHandler');

function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
      return next(new AppError(`Validation failed: ${issues.join(', ')}`, 400, issues));
    }
    req.body = parsed.data;
    next();
  };
}

module.exports = { validateBody };
