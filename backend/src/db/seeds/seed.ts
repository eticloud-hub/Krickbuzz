import { pool } from "../pool.js";
import { hashPassword } from "../../utils/password.js";

async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.error("ADMIN_EMAIL and ADMIN_PASSWORD must be set");
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);

  await pool.query(
    `INSERT INTO users (email, password_hash, name, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin'`,
    [email, passwordHash, "Admin"]
  );

  await pool.query(
    `INSERT INTO matches (id, title, team_a, team_b, status, current_innings, current_seq)
     VALUES ('demo', 'India vs Australia', 'India', 'Australia', 'live', 1, 0)
     ON CONFLICT (id) DO UPDATE SET status = 'live', current_innings = 1, current_seq = 0, updated_at = NOW()`
  );

  console.log("Seed completed successfully");
  await pool.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
