const express = require('express');
const db = require('../../src/database/connection');
const { asyncHandler } = require('./utils');
const { loadPageComponents } = require('./pages');
const { generateSite } = require('../../src/export/generator');
const { sendZip } = require('../../src/export/zip');

const router = express.Router();

async function loadAllPages() {
  const pages = await db('pages').select('*').orderBy('url');
  for (const page of pages) page.components = await loadPageComponents(page.id);
  return pages;
}

// GET /api/export/site → { files } for every page (each in a folder matching its route)
router.get('/site', asyncHandler(async (req, res) => {
  res.json({ files: generateSite(await loadAllPages()) });
}));

// GET /api/export/site.zip → download whole site
router.get('/site.zip', asyncHandler(async (req, res) => {
  await sendZip(res, 'site.zip', generateSite(await loadAllPages()));
}));

module.exports = router;
