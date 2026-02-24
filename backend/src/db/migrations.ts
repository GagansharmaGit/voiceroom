import { exec } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Run database migrations
export async function runMigrations() {
  return new Promise((resolve, reject) => {
    const migrationsPath = path.join(__dirname, "../migrations");
    
    exec(`node ${migrationsPath}/001-initial.js`, (error, stdout, stderr) => {
      if (error) {
        console.error("Migration error:", error);
        reject(error);
        return;
      }
      console.log("Migrations completed:", stdout);
      resolve(stdout);
    });
  });
}
