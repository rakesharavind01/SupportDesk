import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);
import { app } from "./app.js";
import { connectToDatabase } from "./config/db.js";
import { config } from "./config/env.js";

try {
  await connectToDatabase();
  app.listen(config.port, () => {
    console.log(`SupportDesk API listening on port ${config.port}`);
  });
} catch (error) {
  console.error("Failed to start SupportDesk API:", error);
  process.exitCode = 1;
}
