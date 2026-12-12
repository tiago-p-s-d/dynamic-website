const express = require('express');

const router = express.Router();

router.use('/pages', require('./pages'));
router.use('/components', require('./components'));
router.use('/page-components', require('./pageComponents'));

module.exports = router;
