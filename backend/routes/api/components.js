const express = require('express');
const createError = require('http-errors');
const db = require('../../src/database/connection');
const { asyncHandler, parseConfig, parseId } = require('./utils');

const router = express.Router();

const BUILTIN_NAMES = new Set(['text', 'container', 'button', 'image', 'html']);
const NAME_RE = /^[a-z][a-z0-9_-]{0,48}$/;

function serializeRow(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    template: row.template ?? null,
    schema: row.schema ? parseConfig(row.schema) : null,
  };
}

function validateSchema(schema) {
  if (schema === undefined || schema === null) return null;
  if (typeof schema !== 'object' || Array.isArray(schema)) {
    throw createError(400, 'schema must be an object ({ label, fields, defaults })');
  }
  if (schema.fields !== undefined && !Array.isArray(schema.fields)) {
    throw createError(400, 'schema.fields must be an array');
  }
  return JSON.stringify(schema);
}

// GET /api/components → available component types (built-in + custom)
router.get('/', asyncHandler(async (req, res) => {
  const rows = await db('components').select('id', 'name', 'description', 'template', 'schema').orderBy('id');
  res.json(rows.map(serializeRow));
}));

// POST /api/components { name, description?, template, schema? }
router.post('/', asyncHandler(async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim().toLowerCase() : '';
  if (!NAME_RE.test(name)) {
    throw createError(400, 'name must start with a letter and contain only lowercase letters, numbers, "-" or "_"');
  }
  const template = typeof req.body.template === 'string' ? req.body.template.trim() : '';
  if (!template) throw createError(400, 'template is required');

  const existing = await db('components').where({ name }).first();
  if (existing) throw createError(409, `Component "${name}" already exists`);

  const [id] = await db('components').insert({
    name,
    description: typeof req.body.description === 'string' ? req.body.description.trim() : null,
    template,
    schema: validateSchema(req.body.schema),
  });

  res.status(201).json(serializeRow(await db('components').where({ id }).first()));
}));

// PUT /api/components/:id { description?, template?, schema? }
router.put('/:id', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const current = await db('components').where({ id }).first();
  if (!current) throw createError(404, 'Component not found');

  const changes = {};
  if (req.body.description !== undefined) {
    changes.description = req.body.description === null ? null : String(req.body.description).trim();
  }
  if (req.body.template !== undefined) {
    const tpl = String(req.body.template).trim();
    if (!tpl) throw createError(400, 'template cannot be empty');
    changes.template = tpl;
  }
  if (req.body.schema !== undefined) changes.schema = validateSchema(req.body.schema);
  if (!Object.keys(changes).length) throw createError(400, 'Nothing to update');

  await db('components').where({ id }).update({ ...changes, updated_at: db.fn.now() });
  res.json(serializeRow(await db('components').where({ id }).first()));
}));

// DELETE /api/components/:id
router.delete('/:id', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const current = await db('components').where({ id }).first();
  if (!current) throw createError(404, 'Component not found');
  if (BUILTIN_NAMES.has(current.name)) {
    throw createError(400, `Built-in component "${current.name}" cannot be deleted`);
  }

  try {
    await db('components').where({ id }).del();
    res.status(204).end();
  } catch (err) {
    if (err && (err.code === 'ER_ROW_IS_REFERENCED_2' || err.errno === 1451)) {
      throw createError(409, 'Component is in use on one or more pages');
    }
    throw err;
  }
}));

module.exports = router;
