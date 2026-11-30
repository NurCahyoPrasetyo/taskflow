// Jalankan dengan `npm run db:seed`. Hanya untuk database dev, jangan ke production.
import { createDatabase } from "./client";
import { requireEnv } from "./env";
import { loadLocalEnv } from "./load-local-env";
import { seedDemoData } from "./seed";

async function main() {
  loadLocalEnv();
  if (process.env.NODE_ENV === "production") {
    throw new Error("Seed data contoh tidak boleh dijalankan di production.");
  }

  const { db, close } = createDatabase(requireEnv("DATABASE_URL"));
  try {
    const counts = await db.transaction((tx) => seedDemoData(tx));
    console.log(
      `Seed selesai: workspace demo, ${counts.clients} client, ${counts.projects} project, ${counts.tasks} task.`,
    );
  } finally {
    await close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
