const Server = require("../../helpers/Server");
const { createProxyMiddleware } = require('http-proxy-middleware');
require("dotenv").config();

const server = new Server({ PORT: process.env.PORT });

server.setupRoot("/", "API Gateway is up and running");

server.app.use('/api/auth', createProxyMiddleware({ target: 'http://localhost:4000/api/auth', changeOrigin: true }));
server.app.use('/api/products', createProxyMiddleware({ target: 'http://localhost:5000/api/products', changeOrigin: true }));
server.app.use('/orders', createProxyMiddleware({ target: 'http://localhost:3003', changeOrigin: true }));

server.start("API Gateway running");

module.exports = { server };
