const Server = require("../../helpers/Server");
require("dotenv").config();
const route = require("./routes/auth");

const server = new Server({ PORT: process.env.PORT });

server.configureMiddleware();
server.setupRoot("/", "Auth Service is up and running");
server.mongooseConnection(process.env.MONGODB_URL);
server.app.use("/api/auth", route);

server.start("Auth Service running");

module.exports = { server };
