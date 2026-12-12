const express = require('express');
const db = require('../../src/database/connection');
const { asyncHandler } = require('./utils');

const router = express.Router();

// GET /api/components → available component types
router.get('/', asyncHandler(async (req, res) => {
  const components = await db('components').select('id', 'name', 'description').orderBy('id');
  res.json(components);
}));

module.exports = router;
