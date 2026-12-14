const express = require('express');

const { backendRouter, runtimeRouter } = require('./backendBuilder');

const router = express.Router();

router.use('/pages', require('./pages'));
router.use('/components', require('./components'));
router.use('/page-components', require('./pageComponents'));
router.use('/export', require('./export'));
router.use('/backend', backendRouter);
router.use('/runtime', runtimeRouter);

module.exports = router;
