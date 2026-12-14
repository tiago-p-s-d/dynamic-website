const express = require('express');
const createError = require('http-errors');
const db = require('../../src/database/connection');
const { asyncHandler, normalizeUrl, parseConfig, parseId } = require('./utils');
const { generatePage } = require('../../src/export/generator');
const { sendZip, slugify } = require('../../src/export/zip');

const router = express.Router();

async function loadPageComponents(pageId) {
  const rows = await db('page_components as pc')
    .join('components as c', 'c.id', 'pc.component_id')
    .where('pc.page_id', pageId)
    .select(
      'pc.id',
      'pc.page_id',
      'pc.parent_id',
      'pc.component_id',
      'c.name as component',
      'c.template as template',
      'pc.order_index',
      'pc.config'
    )
    .orderBy([{ column: 'pc.order_index' }, { column: 'pc.id' }]);

  return rows.map((row) => ({ ...row, config: parseConfig(row.config) }));
}

// GET /api/pages?url=/minha-rota → page + ordered components
// GET /api/pages                → list of pages
router.get('/', asyncHandler(async (req, res) => {
  if (req.query.url === undefined) {
    const pages = await db('pages').select('*').orderBy('url');
    return res.json(pages);
  }

  const url = normalizeUrl(req.query.url);
  const page = await db('pages').where({ url }).first();
  if (!page) throw createError(404, `Page not found: ${url}`);

  page.components = await loadPageComponents(page.id);
  res.json(page);
}));

// GET /api/pages/:id → page + ordered components
router.get('/:id', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const page = await db('pages').where({ id }).first();
  if (!page) throw createError(404, 'Page not found');

  page.components = await loadPageComponents(page.id);
  res.json(page);
}));

async function loadPageOr404(idParam) {
  const id = parseId(idParam);
  const page = await db('pages').where({ id }).first();
  if (!page) throw createError(404, 'Page not found');
  page.components = await loadPageComponents(page.id);
  return page;
}

// GET /api/pages/:id/export → { files: [{ path, content }] } (index.html, styles.css, script.js)
router.get('/:id/export', asyncHandler(async (req, res) => {
  const page = await loadPageOr404(req.params.id);
  res.json({ page: { id: page.id, url: page.url, title: page.title }, files: generatePage(page) });
}));

// GET /api/pages/:id/export.zip → download
router.get('/:id/export.zip', asyncHandler(async (req, res) => {
  const page = await loadPageOr404(req.params.id);
  await sendZip(res, `${slugify(page.url)}.zip`, generatePage(page));
}));

// POST /api/pages { url, title }
router.post('/', asyncHandler(async (req, res) => {
  const url = normalizeUrl(req.body.url);
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  if (!url || !title) throw createError(400, 'url and title are required');

  const existing = await db('pages').where({ url }).first();
  if (existing) throw createError(409, `A page already exists for ${url}`);

  const [id] = await db('pages').insert({ url, title });
  res.status(201).json(await db('pages').where({ id }).first());
}));

// PUT /api/pages/:id { url?, title?, custom_css?, custom_js? }
router.put('/:id', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const changes = {};
  if (req.body.url !== undefined) changes.url = normalizeUrl(req.body.url);
  if (req.body.title !== undefined) changes.title = String(req.body.title).trim();
  if (req.body.custom_css !== undefined) {
    changes.custom_css = req.body.custom_css === null ? null : String(req.body.custom_css);
  }
  if (req.body.custom_js !== undefined) {
    changes.custom_js = req.body.custom_js === null ? null : String(req.body.custom_js);
  }
  if (changes.url === null || changes.title === '') throw createError(400, 'Invalid url or title');
  if (!Object.keys(changes).length) throw createError(400, 'Nothing to update');

  if (changes.url) {
    const clash = await db('pages').where({ url: changes.url }).whereNot({ id }).first();
    if (clash) throw createError(409, `A page already exists for ${changes.url}`);
  }

  const updated = await db('pages').where({ id }).update({ ...changes, updated_at: db.fn.now() });
  if (!updated) throw createError(404, 'Page not found');
  res.json(await db('pages').where({ id }).first());
}));

// DELETE /api/pages/:id (page_components cascade)
router.delete('/:id', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const deleted = await db('pages').where({ id }).del();
  if (!deleted) throw createError(404, 'Page not found');
  res.status(204).end();
}));

module.exports = router;
module.exports.loadPageComponents = loadPageComponents;
