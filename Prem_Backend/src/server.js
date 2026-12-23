import "dotenv/config";

const { default: app } = await import("./app.js");
const { getDatabase } = await import("./database/database.js");
const { recoverInterruptedRuns } = await import("./services/recovery.js");

const PORT = process.env.PORT || 5100;

try {
  getDatabase();

  app.listen(PORT, (error) => {
    if (error) {
      console.error("Failed to start TaskForge:", error.message);
      process.exit(1);
    }
    console.log(`TaskForge backend running on http://localhost:${PORT}`);
    console.log("SQLite database connected");
    console.log("API routes available at /api");
    recoverInterruptedRuns().catch((err) => console.error("Recovery error:", err));
  });
} catch (error) {
  console.error("Failed to initialize TaskForge:", error);
  process.exit(1);
}
// SonarQube Cloud analysis refresh
