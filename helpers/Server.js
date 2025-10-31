const express = require("express");
const http = require("http");
const cors = require("cors");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");

class Server {
  constructor({ PORT }) {
    this.app = express();
    this.port = PORT || 3000;
    this.server = http.createServer(this.app);
  }

  configureMiddleware() {
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
    this.app.use(cors({ origin: "*" }));
    this.app.use(bodyParser.json());
    this.app.use(bodyParser.urlencoded({ extended: true }));
  }

  setupRoot(path = "/", message = "Server is up and running") {
    this.app.get(path, (req, res) => {
      try {
        return res.status(200).send(message);
      } catch (error) {
        return res.status(500).send(error.message);
      }
    });
  }

  mongooseConnection(MONGODB_URL) {
    mongoose
      .connect(MONGODB_URL, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      })
      .then(() => console.log("MongoDB connected"))
      .catch((err) => console.error("MongoDB connection error:", err));
  }

  start(Message) {
    this.server.listen(this.port, "0.0.0.0", () => {
      console.log(`${Message} on ${this.port}`);
    });
  }
}

module.exports = Server;
