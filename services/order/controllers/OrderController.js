const mongoose = require('mongoose');
const Order = require('../models/Order');
const Outbox = require('../models/Outbox');
const { v4: uuidv4 } = require('uuid');

class OrderController {
  async createOrder(req, res) {
    try {
      const idempotencyKey = req.header('Idempotency-Key');
      const { items } = req.body;
      let userId = req.user.sub;
      if (!idempotencyKey) return res.status(400).json({ error: 'Missing Idempotency-Key' });

      const existing = await Order.findOne({ idempotencyKey });
      if (existing) return res.status(200).json(existing);

      const session = await mongoose.startSession();
      session.startTransaction();
      const orderId = uuidv4();
      const total = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
      const order = new Order({ orderId, userId, items, total, status: 'pending_inventory', idempotencyKey });
      const event = new Outbox({
        topic: 'order.created',
        key: orderId,
        payload: { orderId, userId, items }
      });
      await order.save({ session });
      await event.save({ session });
      await session.commitTransaction();
      return res.status(201).json({ orderId, status: order.status });
    } catch (err) {
      await session.abortTransaction();
      return res.status(500).json({ error: err.message });
    } finally {
      session.endSession();
    }
  }
}

module.exports = new OrderController();
