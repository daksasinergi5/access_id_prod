import { closeDb } from "./index";
import { ensureSchema } from "./bootstrap";

ensureSchema()
  .then(async () => {
    await closeDb();
    console.log("Database schema bootstrapped successfully.");
    process.exit(0);
  })
  .catch(async (err) => {
    await closeDb();
    console.error("Failed to bootstrap schema:", err);
    process.exit(1);
  });
