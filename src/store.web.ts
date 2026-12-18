// Browser builds are for reviewing screens only. Field records require native SQLCipher.
import type { SQLiteDatabase } from "expo-sqlite";
export type Entry = {
  id: string;
  payload: string;
  state: string;
  attempts: number;
  next_try: number;
};
export async function openStore(_owner: number): Promise<SQLiteDatabase> {
  throw new Error("Encrypted field storage requires the Android or iOS app.");
}
export async function save(
  _db: SQLiteDatabase,
  _fields: Record<string, string>,
): Promise<void> {
  throw new Error("Use the mobile app to save encounters.");
}
export async function entries(_db: SQLiteDatabase): Promise<Entry[]> {
  return [];
}
export async function saveFormSubmission(
  _db: SQLiteDatabase,
  _payload: Record<string, unknown>,
): Promise<void> {
  throw new Error("Use the Android or iOS app to collect forms.");
}
