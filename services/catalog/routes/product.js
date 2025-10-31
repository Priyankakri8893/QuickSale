const express = require('express');
const router = express.Router();
const controller = require('../controllers/ProductController');

router.get('/', controller.list);
router.post('/', controller.add);
router.post('/reserve', controller.reserve);

module.exports = router;
