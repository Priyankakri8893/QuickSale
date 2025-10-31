const { Kafka } = require('kafkajs');
const Order = require('../models/Order');

module.exports = async function inventoryConsumer() {
  const kafka = new Kafka({ brokers: [process.env.KAFKA_BROKER || 'localhost:9092'] });
  const consumer = kafka.consumer({ groupId: 'order-service-inventory-consumer' });
  const producer = kafka.producer();
  await consumer.connect();
  await producer.connect();
  await consumer.subscribe({ topic: 'inventory.result', fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const value = message.value.toString();
      const event = JSON.parse(value);
      const payload = event.payload;
      const { orderId, success } = payload;
      console.log('Order service received inventory.result', orderId, success);

      // update order status
      const newStatus = success ? 'confirmed' : 'failed';
      await Order.findOneAndUpdate({ orderId }, { $set: { status: newStatus, updatedAt: new Date() } });

      // publish order.status
      const statusEvent = { type: 'order.status', payload: { orderId, status: newStatus, userId: payload.userId } };
      await producer.send({ topic: 'order.status', messages: [{ key: orderId, value: JSON.stringify(statusEvent) }] });
    }
  });
};
