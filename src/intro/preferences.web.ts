// The browser preference contains no volunteer identity, session or field data.
const key = "central-onboarding-v1";
export async function hasCompletedIntro(): Promise<boolean> {
  return localStorage.getItem(key) === "complete";
}
export async function rememberIntro(): Promise<void> {
  localStorage.setItem(key, "complete");
}
