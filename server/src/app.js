const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

const todoRoutes = require("./routes/todoRoutes");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());
  if (process.env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
  }

  app.get("/health", (req, res) => {
    res.json({ success: true, message: "OK" });
  });

  app.use("/api/todos", todoRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
