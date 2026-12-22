import * as SecureStore from "expo-secure-store";
import type { Language } from "./engine";
const key = "central-language-v1";
export function readLanguage() {
  return SecureStore.getItemAsync(key);
}
export function writeLanguage(language: Language) {
  return SecureStore.setItemAsync(key, language);
}
