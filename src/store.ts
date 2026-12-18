import * as SQLite from "expo-sqlite";
import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
export type Entry = {
  id: string;
  payload: string;
  state: string;
  attempts: number;
  next_try: number;
};
export async function openStore(owner: number) {
  const db = await SQLite.openDatabaseAsync(`central-${owner}.db`);
  const cipher = await db.getFirstAsync("PRAGMA cipher_version");
  if (!cipher) {
    await db.closeAsync();
    throw new Error(
      "Encrypted storage is unavailable. Install a native SQLCipher build.",
    );
  }
  const keyName = `central-key-${owner}`;
  let key = await SecureStore.getItemAsync(keyName);
  if (!key) {
    key = Array.from(await Crypto.getRandomBytesAsync(32), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    await SecureStore.setItemAsync(keyName, key, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }
  if (!/^[a-f0-9]{64}$/.test(key)) throw new Error("Invalid storage key.");
  await db.execAsync(`PRAGMA key = "x'${key}'"; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL;
    CREATE TABLE IF NOT EXISTS encounters(id TEXT PRIMARY KEY, payload TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0, next_try INTEGER NOT NULL DEFAULT 0); CREATE TABLE IF NOT EXISTS drafts(id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL); CREATE TABLE IF NOT EXISTS workspace_cache(id INTEGER PRIMARY KEY CHECK(id=1),payload TEXT NOT NULL); CREATE TABLE IF NOT EXISTS workspace_outbox(id INTEGER PRIMARY KEY CHECK(id=1),payload TEXT NOT NULL); CREATE TABLE IF NOT EXISTS forms_cache(project_id TEXT PRIMARY KEY,payload TEXT NOT NULL); CREATE TABLE IF NOT EXISTS form_drafts(form_version_id TEXT PRIMARY KEY,payload TEXT NOT NULL); PRAGMA user_version = 3;`);
  return db;
}
export async function save(
  db: SQLite.SQLiteDatabase,
  fields: Record<string, string>,
) {
  const id = Crypto.randomUUID();
  const payload = {
    ...fields,
    id,
    schemaVersion: 1,
    consent: true,
    collectedAt: new Date().toISOString(),
  };
  // The record is the queue item: a single durable insert prevents a record/queue split.
  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync(
      "INSERT INTO encounters(id,payload) VALUES(?,?)",
      id,
      JSON.stringify(payload),
    );
    await tx.runAsync("DELETE FROM drafts WHERE id=1");
  });
}
export async function entries(db: SQLite.SQLiteDatabase) {
  return db.getAllAsync<Entry>(
    "SELECT * FROM encounters ORDER BY rowid DESC LIMIT 100",
  );
}
export async function saveFormSubmission(
  db: SQLite.SQLiteDatabase,
  payload: Record<string, unknown>,
) {
  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync(
      "INSERT INTO encounters(id,payload) VALUES(?,?)",
      String(payload.id),
      JSON.stringify(payload),
    );
    await tx.runAsync(
      "DELETE FROM form_drafts WHERE form_version_id=?",
      String(payload.formVersionId),
    );
  });
}
