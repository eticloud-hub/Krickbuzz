import { pool } from "./pool.js";

async function main(): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      "DELETE FROM balls WHERE match_id = $1",
      ["demo"]
    );
    await client.query(
      "DELETE FROM predictions WHERE match_id = $1",
      ["demo"]
    );
    await client.query(
      "DELETE FROM chat_messages WHERE match_id = $1",
      ["demo"]
    );
    await client.query(
      "DELETE FROM innings_summaries WHERE match_id = $1",
      ["demo"]
    );

    await client.query(
      "UPDATE matches SET current_seq = 0, current_innings = 1, updated_at = NOW() WHERE id = $1",
      ["demo"]
    );

    await client.query("COMMIT");
    console.log("Demo data reset successfully");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Reset failed:", err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
