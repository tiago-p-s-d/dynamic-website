const crypto = require('node:crypto');
const createError = require('http-errors');

const APP_PREFIX = 'app_';
const IDENT_RE = /^[a-z][a-z0-9_]{0,48}$/;
const RESERVED_COLUMNS = new Set(['id', 'created_at', 'updated_at']);
const SUPPORTED_TYPES = new Set(['string', 'text', 'integer', 'decimal', 'boolean', 'datetime', 'password']);

function validateIdentifier(raw, label = 'identifier') {
  const name = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (!IDENT_RE.test(name)) {
    throw createError(400, `Invalid ${label}: must start with a letter and contain only lowercase letters, numbers, or "_"`);
  }
  return name;
}

function toPhysicalTableName(logicalName) {
  const clean = validateIdentifier(logicalName, 'table name');
  if (clean.startsWith(APP_PREFIX)) {
    throw createError(400, 'Table name should not include the internal "app_" prefix');
  }
  return `${APP_PREFIX}${clean}`;
}

function validateColumns(columns) {
  if (!Array.isArray(columns) || columns.length === 0) {
    throw createError(400, 'At least one column is required');
  }
  const seen = new Set();
  return columns.map((col) => {
    const name = validateIdentifier(col?.name, 'column name');
    if (RESERVED_COLUMNS.has(name)) {
      throw createError(400, `Column "${name}" is managed automatically`);
    }
    if (seen.has(name)) {
      throw createError(400, `Duplicate column "${name}"`);
    }
    seen.add(name);

    const type = typeof col?.type === 'string' ? col.type.trim().toLowerCase() : 'string';
    if (!SUPPORTED_TYPES.has(type)) {
      throw createError(400, `Unsupported column type "${type}"`);
    }
    return {
      name,
      type,
      nullable: Boolean(col?.nullable),
      unique: Boolean(col?.unique),
    };
  });
}

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(plain, stored) {
  if (typeof stored !== 'string' || !stored.startsWith('scrypt$')) return false;
  const [, salt, expectedHex] = stored.split('$');
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(String(plain), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function isPasswordField(colName) {
  return colName === 'password' || colName === 'password_hash' || colName.endsWith('_password');
}

function sanitizeRow(row) {
  if (!row || typeof row !== 'object') return row;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (isPasswordField(k) || (typeof v === 'string' && v.startsWith('scrypt$'))) continue;
    out[k] = v;
  }
  return out;
}

module.exports = {
  APP_PREFIX,
  SUPPORTED_TYPES,
  validateIdentifier,
  toPhysicalTableName,
  validateColumns,
  hashPassword,
  verifyPassword,
  isPasswordField,
  sanitizeRow,
};
