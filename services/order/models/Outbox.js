const mongoose = require('mongoose');
const outboxSchema = new mongoose.Schema({
    topic: String,
    key: String,
    payload: mongoose.Schema.Types.Mixed,
    dispatched: { type: Boolean, default: false },
    dispatchedAt: Date,
}, { timestamps: true });
module.exports = mongoose.model('Outbox', outboxSchema);
