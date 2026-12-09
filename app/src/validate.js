// Input validation. Returns { value, errors } where errors is [{field, message}].

export const SYSTEM_TYPES = ['rag', 'agent', 'chatbot', 'classifier', 'extraction', 'other'];
export const STAGES = ['idea', 'prototype', 'production'];
export const STATUSES = ['new', 'triaged', 'planned', 'answered', 'declined'];

export const LIMITS = {
  titleMin: 3,
  titleMax: 120,
  description: 2000,
  contactName: 120,
  email: 254,
  company: 120,
  role: 120,
  statusNote: 2000
};

// Pragmatic email check: one @, no whitespace, a dot in the domain part.
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

/**
 * @typedef {{field: string, message: string}} FieldError
 * @typedef {object} NewRequest
 * @property {string} title
 * @property {string} description
 * @property {string} system_type
 * @property {string} stage
 * @property {0|1} is_public
 * @typedef {object} NewLead
 * @property {string} contact_name
 * @property {string} email
 * @property {string} company
 * @property {string} role
 */

/** @param {unknown} v */
function isTrue(v) {
  if (v === true || v === 1) return true;
  if (typeof v === 'string') return ['true', 'on', '1', 'yes'].includes(v.trim().toLowerCase());
  return false;
}

/** @param {unknown} v */
function isFalse(v) {
  if (v === false || v === 0) return true;
  if (typeof v === 'string') return ['false', 'off', '0', 'no'].includes(v.trim().toLowerCase());
  return false;
}

/**
 * Read an optional string field. Non-strings (other than null/undefined) are errors.
 * @param {Record<string, unknown>} input
 * @param {string} field
 * @param {FieldError[]} errors
 * @returns {string}
 */
function str(input, field, errors) {
  const v = input[field];
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string') {
    errors.push({ field, message: 'must be a string' });
    return '';
  }
  return v.trim();
}

/**
 * @param {string} value
 * @param {string} field
 * @param {number} max
 * @param {FieldError[]} errors
 */
function maxLen(value, field, max, errors) {
  if (value.length > max) errors.push({ field, message: `must be at most ${max} characters` });
}

/** @param {string} email */
export function isValidEmail(email) {
  return EMAIL_RE.test(email);
}

/**
 * Validate a submission body (already parsed from JSON or form data).
 * @param {unknown} body
 * @returns {{ errors: FieldError[], request?: NewRequest, lead?: NewLead | null }}
 */
export function validateSubmission(body) {
  /** @type {FieldError[]} */
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: [{ field: 'body', message: 'must be a JSON object or form data' }] };
  }
  const input = /** @type {Record<string, unknown>} */ (body);

  const title = str(input, 'title', errors);
  if (title.length < LIMITS.titleMin || title.length > LIMITS.titleMax) {
    errors.push({
      field: 'title',
      message: `must be between ${LIMITS.titleMin} and ${LIMITS.titleMax} characters`
    });
  }

  const description = str(input, 'description', errors);
  maxLen(description, 'description', LIMITS.description, errors);

  const systemType = str(input, 'system_type', errors) || 'other';
  if (!SYSTEM_TYPES.includes(systemType)) {
    errors.push({ field: 'system_type', message: `must be one of ${SYSTEM_TYPES.join(', ')}` });
  }

  const stage = str(input, 'stage', errors) || 'prototype';
  if (!STAGES.includes(stage)) {
    errors.push({ field: 'stage', message: `must be one of ${STAGES.join(', ')}` });
  }

  /** @type {0|1} */
  let isPublic = 1;
  const rawPublic = input.is_public;
  if (rawPublic !== undefined && rawPublic !== null && rawPublic !== '') {
    if (isTrue(rawPublic)) isPublic = 1;
    else if (isFalse(rawPublic)) isPublic = 0;
    else errors.push({ field: 'is_public', message: 'must be true or false' });
  }

  const contactName = str(input, 'contact_name', errors);
  maxLen(contactName, 'contact_name', LIMITS.contactName, errors);
  const email = str(input, 'email', errors);
  const company = str(input, 'company', errors);
  maxLen(company, 'company', LIMITS.company, errors);
  const role = str(input, 'role', errors);
  maxLen(role, 'role', LIMITS.role, errors);

  /** @type {NewLead | null} */
  let lead = null;
  if (email) {
    if (email.length > LIMITS.email) {
      errors.push({ field: 'email', message: `must be at most ${LIMITS.email} characters` });
    } else if (!isValidEmail(email)) {
      errors.push({ field: 'email', message: 'must be a valid email address' });
    }
    if (!isTrue(input.consent)) {
      errors.push({
        field: 'consent',
        message: 'must be given to store your contact details'
      });
    }
    lead = { contact_name: contactName, email, company, role };
  } else if (contactName || company || role) {
    errors.push({
      field: 'email',
      message: 'is required if you leave contact details (or leave them all empty)'
    });
  }

  if (errors.length) return { errors };
  return {
    errors,
    request: { title, description, system_type: systemType, stage, is_public: isPublic },
    lead
  };
}

/**
 * Validate an optional ?status= filter. Empty means no filter.
 * @param {string | null} status
 * @returns {{ errors: FieldError[], status: string | null }}
 */
export function validateStatusFilter(status) {
  if (status === null || status === '') return { errors: [], status: null };
  if (!STATUSES.includes(status)) {
    return {
      errors: [{ field: 'status', message: `must be one of ${STATUSES.join(', ')}` }],
      status: null
    };
  }
  return { errors: [], status };
}

/**
 * Validate an admin status update body.
 * @param {unknown} body
 * @returns {{ errors: FieldError[], status?: string, status_note?: string | null }}
 */
export function validateStatusUpdate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: [{ field: 'body', message: 'must be a JSON object' }] };
  }
  const input = /** @type {Record<string, unknown>} */ (body);
  /** @type {FieldError[]} */
  const errors = [];
  const status = input.status;
  if (typeof status !== 'string' || !STATUSES.includes(status)) {
    errors.push({ field: 'status', message: `must be one of ${STATUSES.join(', ')}` });
  }
  /** @type {string | null} */
  let note = null;
  if (input.status_note !== undefined && input.status_note !== null) {
    if (typeof input.status_note !== 'string') {
      errors.push({ field: 'status_note', message: 'must be a string' });
    } else {
      note = input.status_note.trim();
      maxLen(note, 'status_note', LIMITS.statusNote, errors);
    }
  }
  if (errors.length) return { errors };
  return { errors, status: /** @type {string} */ (status), status_note: note };
}

/**
 * Parse a positive integer id from a path segment.
 * @param {string} raw
 * @returns {number | null}
 */
export function parseId(raw) {
  if (!/^[1-9][0-9]{0,15}$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) ? n : null;
}
