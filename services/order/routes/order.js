const express = require('express');
const router = express.Router();
const controller = require('../controllers/OrderController');

router.post('/', controller.createOrder);

module.exports = router;
