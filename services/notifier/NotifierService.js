const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const { Kafka } = require('kafkajs');

class NotifierService {
  constructor() {
    this.userSockets = new Map();
    this.JWT_SECRET = process.env.JWT_SECRET || 'secret';
    this.kafka = new Kafka({ brokers: [process.env.KAFKA_BROKER || 'localhost:9092'] });
    this.wss = new WebSocket.Server({ port: process.env.PORT || 3004 });
  }

  start() {
    this.wss.on('connection', (ws, req) => {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const token = url.searchParams.get('token');
      try {
        const user = jwt.verify(token, this.JWT_SECRET);
        if (!this.userSockets.has(user.sub)) this.userSockets.set(user.sub, new Set());
        this.userSockets.get(user.sub).add(ws);
        ws.on('close', () => this.userSockets.get(user.sub).delete(ws));
        ws.send(JSON.stringify({ message: 'connected' }));
      } catch {
        ws.close();
      }
    });
    this.consumeKafka();
  }

  async consumeKafka() {
    const consumer = this.kafka.consumer({ groupId: 'notifier-group' });
    await consumer.connect();
    await consumer.subscribe({ topic: 'order.status' });
    await consumer.run({
      eachMessage: async ({ message }) => {
        const { payload } = JSON.parse(message.value.toString());
        const { userId, orderId, status } = payload;
        const conns = this.userSockets.get(userId);
        if (conns) {
          for (const ws of conns)
            if (ws.readyState === WebSocket.OPEN)
              ws.send(JSON.stringify({ type: 'order.update', orderId, status }));
        }
      }
    });
  }
}

module.exports = NotifierService;
