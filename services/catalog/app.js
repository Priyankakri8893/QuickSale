const Server = require("../../helpers/Server");
require("dotenv").config();
const productRoutes = require('./routes/product');
const { initProducer } = require('./kafka/producer');

const server = new Server({ PORT: process.env.PORT });

server.configureMiddleware();
server.setupRoot("/", "Catalog Service is up and running");
server.mongooseConnection(process.env.MONGODB_URL);

server.app.use('/api/products', productRoutes);
// await initProducer();

server.start("Auth Service running");

module.exports = { server };
