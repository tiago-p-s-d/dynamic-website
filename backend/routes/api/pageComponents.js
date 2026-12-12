const express = require('express');
const createError = require('http-errors');
const db = require('../../src/database/connection');
const { asyncHandler, parseConfig, parseId } = require('./utils');

const router = express.Router();

async function findById(id) {
  const row = await db('page_components as pc')
    .join('components as c', 'c.id', 'pc.component_id')
    .where('pc.id', id)
    .select('pc.*', 'c.name as component')
    .first();
  if (row) row.config = parseConfig(row.config);
  return row;
}

/** Accepts either component_id or component (name). */
async function resolveComponentId(body) {
  if (body.component_id !== undefined) {
    const id = parseId(body.component_id, 'component_id');
    const exists = await db('components').where({ id }).first();
    if (!exists) throw createError(400, 'Unknown component_id');
    return id;
  }
  if (typeof body.component === 'string') {
    const comp = await db('components').where({ name: body.component }).first();
    if (!comp) throw createError(400, `Unknown component: ${body.component}`);
    return comp.id;
  }
  throw createError(400, 'component_id or component is required');
}

async function validateParent(parentId, pageId, selfId) {
  if (parentId === null || parentId === undefined) return null;
  const id = parseId(parentId, 'parent_id');
  if (id === selfId) throw createError(400, 'A component cannot be its own parent');
  const parent = await db('page_components').where({ id }).first();
  if (!parent || parent.page_id !== pageId) throw createError(400, 'parent_id must belong to the same page');
  return id;
}

function validateConfig(config) {
  if (config === undefined) return undefined;
  if (config === null || typeof config !== 'object' || Array.isArray(config)) {
    throw createError(400, 'config must be a JSON object');
  }
  return JSON.stringify(config);
}

// POST /api/page-components { page_id, component_id | component, parent_id?, order_index?, config? }
router.post('/', asyncHandler(async (req, res) => {
  const pageId = parseId(req.body.page_id, 'page_id');
  const page = await db('pages').where({ id: pageId }).first();
  if (!page) throw createError(400, 'Unknown page_id');

  const componentId = await resolveComponentId(req.body);
  const parentId = await validateParent(req.body.parent_id, pageId);

  let orderIndex = req.body.order_index;
  if (orderIndex === undefined) {
    // append at the end of its siblings
    const q = db('page_components').where({ page_id: pageId });
    parentId === null ? q.whereNull('parent_id') : q.where({ parent_id: parentId });
    const { max } = await q.max('order_index as max').first();
    orderIndex = max === null ? 0 : max + 1;
  } else if (!Number.isInteger(orderIndex)) {
    throw createError(400, 'order_index must be an integer');
  }

  const [id] = await db('page_components').insert({
    page_id: pageId,
    component_id: componentId,
    parent_id: parentId,
    order_index: orderIndex,
    config: validateConfig(req.body.config) ?? JSON.stringify({}),
  });

  res.status(201).json(await findById(id));
}));

// PUT /api/page-components/:id { config?, order_index?, parent_id? }
router.put('/:id', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const current = await db('page_components').where({ id }).first();
  if (!current) throw createError(404, 'Page component not found');

  const changes = {};
  const config = validateConfig(req.body.config);
  if (config !== undefined) changes.config = config;
  if (req.body.order_index !== undefined) {
    if (!Number.isInteger(req.body.order_index)) throw createError(400, 'order_index must be an integer');
    changes.order_index = req.body.order_index;
  }
  if (req.body.parent_id !== undefined) {
    changes.parent_id = await validateParent(req.body.parent_id, current.page_id, id);
  }
  if (!Object.keys(changes).length) throw createError(400, 'Nothing to update');

  await db('page_components').where({ id }).update({ ...changes, updated_at: db.fn.now() });
  res.json(await findById(id));
}));

// DELETE /api/page-components/:id (children cascade)
router.delete('/:id', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const deleted = await db('page_components').where({ id }).del();
  if (!deleted) throw createError(404, 'Page component not found');
  res.status(204).end();
}));

module.exports = router;
