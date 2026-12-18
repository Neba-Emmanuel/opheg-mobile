import * as SecureStore from "expo-secure-store";
const key = "central-onboarding-v1";
export async function hasCompletedIntro(): Promise<boolean> {
  return (await SecureStore.getItemAsync(key)) === "complete";
}
export async function rememberIntro(): Promise<void> {
  await SecureStore.setItemAsync(key, "complete");
}
