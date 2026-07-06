require("dotenv").config();
const createApp = require("./app");
const { connectDB } = require("./db");

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB();
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`✅ Todo API is running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("❌ Failed to start the server:", err.message);
    process.exit(1);
  }
}

start();