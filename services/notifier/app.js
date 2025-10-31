const Server = require("../../helpers/Server");
const NotifierService = require('./NotifierService');

require("dotenv").config();

const server = new Server({ PORT: process.env.PORT });

server.configureMiddleware();
server.setupRoot();

new NotifierService().start();

server.start("Auth Service running");

module.exports = { server };
