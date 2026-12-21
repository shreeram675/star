const { query } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

/**
 * Write an audit event
 */
async function writeAuditEvent({
  entityType,
  entityId,
  action,
  actorId,
  beforeJson = null,
  afterJson = null,
  requestId = null,
  client = null,
}) {
  const id = uuidv4();
  const sql = `
    INSERT INTO audit_events (id, entity_type, entity_id, action, actor_id, before_json, after_json, request_id, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
  `;
  const params = [id, entityType, entityId, action, actorId, beforeJson, afterJson, requestId];

  if (client) {
    await client.query(sql, params);
  } else {
    await query(sql, params);
  }

  return id;
}

module.exports = {
  writeAuditEvent,
};