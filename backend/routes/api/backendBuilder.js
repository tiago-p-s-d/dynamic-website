const express = require('express');
const createError = require('http-errors');
const db = require('../../src/database/connection');
const { asyncHandler, parseId } = require('../api/utils');
const {
  APP_PREFIX,
  validateIdentifier,
  toPhysicalTableName,
  validateColumns,
  hashPassword,
  verifyPassword,
  isPasswordField,
  sanitizeRow,
} = require('../../src/runtime/schemaValidator');

const backendRouter = express.Router();
const runtimeRouter = express.Router();

function applyColumn(table, col) {
  let builder;
  switch (col.type) {
    case 'text':
      builder = table.text(col.name);
      break;
    case 'integer':
      builder = table.integer(col.name);
      break;
    case 'decimal':
      builder = table.decimal(col.name, 12, 2);
      break;
    case 'boolean':
      builder = table.boolean(col.name);
      break;
    case 'datetime':
      builder = table.dateTime(col.name);
      break;
    case 'password':
    case 'string':
    default:
      builder = table.string(col.name, 255);
      break;
  }
  if (col.nullable) builder.nullable();
  else builder.notNullable();
  if (col.unique) builder.unique();
}

async function listAppTables() {
  const rows = await db('information_schema.columns')
    .whereRaw('table_schema = DATABASE()')
    .andWhere('table_name', 'like', `${APP_PREFIX}%`)
    .select('TABLE_NAME as tableName', 'COLUMN_NAME as columnName', 'DATA_TYPE as dataType', 'IS_NULLABLE as isNullable', 'COLUMN_KEY as columnKey')
    .orderBy(['TABLE_NAME', 'ORDINAL_POSITION']);

  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.tableName)) {
      map.set(r.tableName, {
        name: r.tableName.slice(APP_PREFIX.length),
        physicalName: r.tableName,
        columns: [],
      });
    }
    map.get(r.tableName).columns.push({
      name: r.columnName,
      type: r.dataType,
      nullable: r.isNullable === 'YES',
      key: r.columnKey || null,
    });
  }
  return Array.from(map.values());
}

async function ensureAppTable(logicalName) {
  const physical = toPhysicalTableName(logicalName);
  const exists = await db.schema.hasTable(physical);
  if (!exists) throw createError(404, `Table "${logicalName}" not found`);
  return physical;
}

// ---------- /api/backend/tables ----------

backendRouter.get('/tables', asyncHandler(async (req, res) => {
  res.json(await listAppTables());
}));

backendRouter.post('/tables', asyncHandler(async (req, res) => {
  const physical = toPhysicalTableName(req.body.name);
  const columns = validateColumns(req.body.columns);

  if (await db.schema.hasTable(physical)) {
    throw createError(409, `Table "${req.body.name}" already exists`);
  }

  await db.schema.createTable(physical, (table) => {
    table.increments('id').primary();
    for (const col of columns) applyColumn(table, col);
    table.timestamps(true, true);
  });

  const tables = await listAppTables();
  res.status(201).json(tables.find((t) => t.physicalName === physical));
}));

backendRouter.delete('/tables/:table', asyncHandler(async (req, res) => {
  const physical = await ensureAppTable(req.params.table);
  await db.schema.dropTableIfExists(physical);
  res.status(204).end();
}));

// ---------- /api/runtime/:table ----------

runtimeRouter.get('/:table', asyncHandler(async (req, res) => {
  const physical = await ensureAppTable(req.params.table);
  const rows = await db(physical).select('*').orderBy('id', 'desc').limit(100);
  res.json(rows.map(sanitizeRow));
}));

runtimeRouter.post('/:table', asyncHandler(async (req, res) => {
  const physical = await ensureAppTable(req.params.table);
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : null;
  if (!body) throw createError(400, 'JSON object body is required');

  const payload = {};
  for (const [rawKey, val] of Object.entries(body)) {
    const key = validateIdentifier(rawKey, 'column name');
    if (key === 'id' || key === 'created_at' || key === 'updated_at') continue;
    payload[key] = isPasswordField(key) && val != null ? hashPassword(val) : val;
  }
  if (!Object.keys(payload).length) throw createError(400, 'No fields provided');

  const [id] = await db(physical).insert(payload);
  const created = await db(physical).where({ id }).first();
  res.status(201).json(sanitizeRow(created));
}));

runtimeRouter.delete('/:table/:id', asyncHandler(async (req, res) => {
  const physical = await ensureAppTable(req.params.table);
  const id = parseId(req.params.id);
  const deleted = await db(physical).where({ id }).del();
  if (!deleted) throw createError(404, 'Record not found');
  res.status(204).end();
}));

runtimeRouter.post('/:table/login', asyncHandler(async (req, res) => {
  const physical = await ensureAppTable(req.params.table);
  const identifierField = validateIdentifier(req.body.identifierField || 'email', 'identifierField');
  const passwordField = validateIdentifier(req.body.passwordField || 'password', 'passwordField');
  const identifier = req.body.identifier;
  const password = req.body.password;

  if (!identifier || !password) {
    throw createError(400, 'identifier and password are required');
  }

  const row = await db(physical).where({ [identifierField]: identifier }).first();
  if (!row || !verifyPassword(password, row[passwordField])) {
    throw createError(401, 'Invalid credentials');
  }

  res.json({ ok: true, user: sanitizeRow(row) });
}));

module.exports = { backendRouter, runtimeRouter };
