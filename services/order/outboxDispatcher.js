const Outbox = require('./models/Outbox');
const { Kafka } = require('kafkajs');

module.exports = function startOutboxDispatcher() {
  const kafka = new Kafka({ brokers: [process.env.KAFKA_BROKER || 'localhost:9092'] });
  const producer = kafka.producer();

  (async () => {
    await producer.connect();
    console.log('Order outbox dispatcher connected to Kafka');
    setInterval(async () => {
      try {
        const ev = await Outbox.findOneAndUpdate({ dispatched: false }, { $set: { dispatched: 'IN_PROGRESS' } });
        if (!ev) return;
        const msg = { key: ev.key, value: JSON.stringify({ type: ev.topic, payload: ev.payload }) };
        await producer.send({ topic: ev.topic, messages: [msg] });
        await Outbox.updateOne({ _id: ev._id }, { $set: { dispatched: true, dispatchedAt: new Date() } });
      } catch (err) {
        console.error('Outbox dispatch error', err);
      }
    }, 1000);
  })().catch(console.error);
};
