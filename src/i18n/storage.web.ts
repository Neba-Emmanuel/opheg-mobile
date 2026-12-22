import type { Language } from "./engine";
const key = "central-language-v1";
export async function readLanguage() {
  return globalThis.localStorage.getItem(key);
}
export async function writeLanguage(language: Language) {
  globalThis.localStorage.setItem(key, language);
}
