const express = require('express');

const router = express.Router();

router.use('/pages', require('./pages'));
router.use('/components', require('./components'));
router.use('/page-components', require('./pageComponents'));
router.use('/export', require('./export'));

module.exports = router;
