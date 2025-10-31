const Server = require("../../helpers/Server");
require("dotenv").config();
const orderRoutes = require('./routes/order');
// const InventoryConsumer = require('./kafka/InventoryConsumer');
// const OutboxDispatcher = require('./OutboxDispatcher');

const server = new Server({ PORT: process.env.PORT });

server.configureMiddleware();
server.setupRoot('/', 'Order Service is up and running');
server.mongooseConnection(process.env.MONGODB_URL);
server.app.use("/api/order", orderRoutes);
// InventoryConsumer();
// OutboxDispatcher();

server.start("Order Service running");

module.exports = { server };
