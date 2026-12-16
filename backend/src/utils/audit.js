const AuditLog = require('../models/AuditLog');

async function logAudit({
  req = null,
  actor = null,
  action,
  resourceType,
  resourceId = '',
  bookingId = null,
  details = {},
}) {
  try {
    const actorUser = actor || req?.user || null;
    await AuditLog.create({
      actorId: actorUser?._id || actorUser?.id || null,
      actorRole: actorUser?.role || 'system',
      actorEmail: actorUser?.email || '',
      action,
      resourceType,
      resourceId: String(resourceId || ''),
      bookingId: bookingId || null,
      details,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
    });
  } catch (err) {
    console.error('AuditLog write error:', err.message);
  }
}

module.exports = { logAudit };
