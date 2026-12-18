export const encounterSteps = [
  "Registration",
  "Vitals",
  "Clerking",
  "Consultation",
  "Lab",
  "Referral",
  "Review",
] as const;
const detailSteps: Record<string, number> = {
  notes: 6,
  clerking: 2,
  consultation: 3,
  lab: 4,
  referral: 5,
};
export type EncounterFields = Record<string, string>;
export type EncounterIssue = { field: string; message: string; step: number };
export function encounterIssues(
  form: EncounterFields,
  consent: boolean,
): EncounterIssue[] {
  const required = [
    ["projectId", "Choose an assigned project."],
    ["participantCode", "Enter or generate a participant code."],
    ["location", "Enter the community or health area."],
    ["activity", "Choose or enter the outreach activity."],
    ["notes", "Add a brief encounter note."],
  ] as const;
  const issues: EncounterIssue[] = required
    .filter(([key]) => !form[key]?.trim())
    .map(([field, message]) => ({
      field,
      message,
      step: field === "notes" ? 6 : 0,
    }));
  if (!consent)
    issues.push({
      field: "consent",
      message: "Record permission to collect this encounter.",
      step: 0,
    });
  const bounds: Record<string, number> = {
    participantCode: 80,
    location: 200,
    activity: 200,
    notes: 4000,
    clerking: 4000,
    consultation: 4000,
    lab: 4000,
    referral: 4000,
  };
  for (const [field, max] of Object.entries(bounds))
    if ((form[field]?.length ?? 0) > max)
      issues.push({
        field,
        message: `${field} is too long.`,
        step:
          field === "participantCode" ||
          field === "location" ||
          field === "activity"
            ? 0
            : (detailSteps[field] ?? 6),
      });
  for (const [field, label] of [
    ["pulse", "Pulse"],
    ["temperature", "Temperature"],
    ["weight", "Weight"],
  ] as const) {
    const value = form[field]?.trim();
    if (
      value &&
      (!/^-?\d+(\.\d+)?$/.test(value) || !Number.isFinite(Number(value)))
    )
      issues.push({
        field,
        message: `Enter ${label.toLowerCase()} as a number, or leave it blank.`,
        step: 1,
      });
  }
  const pressure = form.bloodPressure?.trim();
  if (pressure && !/^\d{1,3}\/\d{1,3}$/.test(pressure))
    issues.push({
      field: "bloodPressure",
      message: "Enter both blood pressure numbers, or leave both blank.",
      step: 1,
    });
  return issues;
}
export function pressureParts(value: string = ""): [string, string] | null {
  if (!value) return ["", ""];
  const match = value.match(/^(\d{0,3})\/(\d{0,3})$/);
  return match ? [match[1], match[2]] : null;
}
export function updatePressure(
  value: string,
  part: 0 | 1,
  input: string,
): string {
  const parts = pressureParts(value) || ["", ""];
  parts[part] = input.replace(/\D/g, "").slice(0, 3);
  return parts.every((p) => !p) ? "" : parts.join("/");
}
export function recentChoices(
  rows: { payload: string }[],
  field: string,
  projectId?: string,
): string[] {
  const choices = new Set<string>();
  for (const row of rows) {
    try {
      const payload = JSON.parse(row.payload);
      if (
        payload.schemaVersion === 2 ||
        (projectId && payload.projectId !== projectId)
      )
        continue;
      const value = payload[field];
      if (typeof value === "string" && value.trim() && value.length <= 200)
        choices.add(value.trim());
    } catch {
      /* One damaged local display row must not block collection. */
    }
    if (choices.size === 4) break;
  }
  return [...choices];
}
