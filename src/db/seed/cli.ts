import { closeDb } from "../index";
import { runSeed } from "./index";

runSeed()
  .then(async () => {
    await closeDb();
    console.log("Access Indonesia database seeded successfully.");
    process.exit(0);
  })
  .catch(async (err) => {
    await closeDb();
    console.error("Database seed failed:", err);
    process.exit(1);
  });
