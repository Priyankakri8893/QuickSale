const { Kafka } = require('kafkajs');
const kafka = new Kafka({ brokers: [process.env.KAFKA_BROKER || 'localhost:9092'] });
const producer = kafka.producer();

async function initProducer() {
  await producer.connect();
}
module.exports = { producer, initProducer };
