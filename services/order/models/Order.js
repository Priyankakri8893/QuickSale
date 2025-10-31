const mongoose = require('mongoose');
const orderSchema = new mongoose.Schema({
    orderId: { type: String, unique: true },
    userId: { type: String, required: true, ref: 'User' },
    items: [{ sku: String, quantity: Number, price: Number }],
    total: Number,
    status: { type: String, enum: ['created', 'pending_inventory', 'confirmed', 'failed'], default: 'created' },
    idempotencyKey: { type: String, index: true },
}, { timestamps: true });
module.exports = mongoose.model('Order', orderSchema);
