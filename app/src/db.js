// D1 queries. Public queries select an explicit column list from `requests` only,
// so lead fields can never reach a public route.

/** Columns safe to show publicly. Never add lead fields here. */
export const PUBLIC_COLUMNS =
  'id, title, description, system_type, stage, status, status_note, votes, created_at, updated_at';

const ADMIN_COLUMNS =
  'r.id, r.title, r.description, r.system_type, r.stage, r.is_public, r.status, r.status_note, ' +
  'r.votes, r.created_at, r.updated_at, ' +
  'l.request_id AS lead_request_id, l.contact_name, l.email, l.company, l.role, l.consent_at';

const PUBLIC_ORDER = 'ORDER BY votes DESC, created_at DESC, id DESC';
const MAX_ROWS = 500;

/**
 * @typedef {object} PublicRequest
 * @property {number} id
 * @property {string} title
 * @property {string} description
 * @property {string} system_type
 * @property {string} stage
 * @property {string} status
 * @property {string} status_note
 * @property {number} votes
 * @property {string} created_at
 * @property {string} updated_at
 */

/**
 * @param {D1Database} db
 * @param {string | null} status
 * @returns {Promise<PublicRequest[]>}
 */
export async function listPublicRequests(db, status) {
  const where = status ? 'WHERE is_public = 1 AND status = ?1' : 'WHERE is_public = 1';
  const stmt = db.prepare(
    `SELECT ${PUBLIC_COLUMNS} FROM requests ${where} ${PUBLIC_ORDER} LIMIT ${MAX_ROWS}`
  );
  const { results } = await (status ? stmt.bind(status) : stmt).all();
  return /** @type {PublicRequest[]} */ (results);
}

/**
 * @param {D1Database} db
 * @param {number} id
 * @returns {Promise<PublicRequest | null>}
 */
export async function getPublicRequest(db, id) {
  return db
    .prepare(`SELECT ${PUBLIC_COLUMNS} FROM requests WHERE id = ?1 AND is_public = 1`)
    .bind(id)
    .first();
}

/**
 * Insert a request and (optionally) its lead in one transaction.
 * @param {D1Database} db
 * @param {import('./validate.js').NewRequest} req
 * @param {import('./validate.js').NewLead | null} lead
 * @returns {Promise<PublicRequest & {is_public: number}>}
 */
export async function createRequest(db, req, lead) {
  const insertRequest = db
    .prepare(
      'INSERT INTO requests (title, description, system_type, stage, is_public) ' +
        `VALUES (?1, ?2, ?3, ?4, ?5) RETURNING ${PUBLIC_COLUMNS}, is_public`
    )
    .bind(req.title, req.description, req.system_type, req.stage, req.is_public);
  const statements = [insertRequest];
  if (lead) {
    statements.push(
      db
        .prepare(
          'INSERT INTO leads (request_id, contact_name, email, company, role, consent_at) ' +
            "VALUES (last_insert_rowid(), ?1, ?2, ?3, ?4, strftime('%Y-%m-%dT%H:%M:%fZ','now'))"
        )
        .bind(lead.contact_name, lead.email, lead.company, lead.role)
    );
  }
  const [first] = await db.batch(statements);
  return /** @type {any} */ (first.results[0]);
}

/**
 * Record a vote. Returns null when the request does not exist or is private.
 * @param {D1Database} db
 * @param {number} id
 * @param {string} voter  hashed voter id
 * @returns {Promise<{ votes: number, counted: boolean } | null>}
 */
export async function voteForRequest(db, id, voter) {
  const exists = await db
    .prepare('SELECT id FROM requests WHERE id = ?1 AND is_public = 1')
    .bind(id)
    .first();
  if (!exists) return null;
  const inserted = await db
    .prepare('INSERT OR IGNORE INTO votes (request_id, voter) VALUES (?1, ?2)')
    .bind(id, voter)
    .run();
  const counted = inserted.meta.changes === 1;
  if (counted) {
    await db.prepare('UPDATE requests SET votes = votes + 1 WHERE id = ?1').bind(id).run();
  }
  const row = /** @type {{votes: number}} */ (
    await db.prepare('SELECT votes FROM requests WHERE id = ?1').bind(id).first()
  );
  return { votes: row.votes, counted };
}

/**
 * @param {Record<string, any>} row
 */
function toAdminRequest(row) {
  const {
    lead_request_id: leadId,
    contact_name: contactName,
    email,
    company,
    role,
    consent_at: consentAt,
    ...request
  } = row;
  return {
    ...request,
    lead:
      leadId === null || leadId === undefined
        ? null
        : { contact_name: contactName, email, company, role, consent_at: consentAt }
  };
}

/**
 * All requests (public and private) with their lead, newest first.
 * @param {D1Database} db
 * @param {string | null} status
 */
export async function listAdminRequests(db, status) {
  const where = status ? 'WHERE r.status = ?1' : '';
  const stmt = db.prepare(
    `SELECT ${ADMIN_COLUMNS} FROM requests r LEFT JOIN leads l ON l.request_id = r.id ` +
      `${where} ORDER BY r.created_at DESC, r.id DESC LIMIT ${MAX_ROWS}`
  );
  const { results } = await (status ? stmt.bind(status) : stmt).all();
  return results.map(toAdminRequest);
}

/**
 * Update status (and optionally the note). Returns the updated admin row or null if missing.
 * @param {D1Database} db
 * @param {number} id
 * @param {string} status
 * @param {string | null} note  null keeps the existing note
 */
export async function updateRequestStatus(db, id, status, note) {
  const res = await db
    .prepare(
      'UPDATE requests SET status = ?1, status_note = COALESCE(?2, status_note), ' +
        "updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?3"
    )
    .bind(status, note, id)
    .run();
  if (res.meta.changes === 0) return null;
  const row = await db
    .prepare(
      `SELECT ${ADMIN_COLUMNS} FROM requests r LEFT JOIN leads l ON l.request_id = r.id WHERE r.id = ?1`
    )
    .bind(id)
    .first();
  return toAdminRequest(/** @type {Record<string, any>} */ (row));
}
