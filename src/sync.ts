import type { SQLiteDatabase } from "expo-sqlite";
import type { Entry } from "./store";
import { api } from "./api";
const running = new WeakSet<SQLiteDatabase>();
export async function sync(db: SQLiteDatabase, token: string) {
  if (running.has(db)) return;
  running.add(db);
  try {
    const queue = await db.getAllAsync<Entry>(
      "SELECT * FROM encounters WHERE state='pending' AND next_try<=? ORDER BY rowid LIMIT 25",
      Date.now(),
    );
    for (const row of queue) {
      try {
        const payload = JSON.parse(row.payload);
        const ack = await api(
          payload.schemaVersion === 2
            ? "/central/submissions"
            : "/central/encounters",
          payload,
          token,
        );
        if (ack.id !== row.id || ack.acknowledged !== true)
          throw new Error("Missing acknowledgment");
        await db.runAsync(
          "UPDATE encounters SET state='synced' WHERE id=?",
          row.id,
        );
      } catch (e) {
        const status = (e as { status?: number }).status;
        if (status === 401)
          throw new Error(
            "Sign in again to resume syncing. Local records are safe.",
          );
        if (
          status === 400 ||
          status === 403 ||
          status === 409 ||
          status === 413
        ) {
          await db.runAsync(
            "UPDATE encounters SET state='review' WHERE id=?",
            row.id,
          );
          continue;
        }
        const delay =
          Math.min(300000, 2000 * 2 ** Math.min(row.attempts, 8)) +
          Math.random() * 1000;
        await db.runAsync(
          "UPDATE encounters SET attempts=attempts+1,next_try=? WHERE id=?",
          Date.now() + delay,
          row.id,
        );
        throw new Error(
          "Connection unavailable. Saved records will retry automatically.",
        );
      }
    }
  } finally {
    running.delete(db);
  }
}
