// Kept identical to opheg-central/src/forms/contract.ts; verified by contract tests.
export type FormField = {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "boolean" | "choice";
  required: boolean;
  unit?: string;
  min?: number;
  max?: number;
  options?: string[];
};
export type PublishedForm = {
  id: string;
  project_id: string;
  form_key: string;
  version: number;
  title: string;
  consent_text: string;
  fields: FormField[];
  created_at: string;
};
export type Answers = Record<string, string | number | boolean | null>;
export function validDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
function label(value: unknown, name: string, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw new Error(`Enter a valid ${name} (up to ${max} characters).`);
  return value.trim();
}
export function validateFields(input: unknown): FormField[] {
  if (!Array.isArray(input) || input.length < 1 || input.length > 50)
    throw new Error("A form needs between 1 and 50 fields.");
  const keys = new Set<string>();
  return input.map((x) => {
    if (!x || typeof x !== "object" || Array.isArray(x))
      throw new Error("Invalid form field.");
    const key = label(x.key, "field key", 50);
    if (
      !/^[a-z][a-z0-9_]*$/.test(key) ||
      keys.has(key) ||
      ["constructor", "prototype", "__proto__"].includes(key)
    )
      throw new Error(
        "Field keys must be unique lowercase names using letters, numbers and underscores.",
      );
    keys.add(key);
    if (
      !["text", "number", "date", "boolean", "choice"].includes(x.type) ||
      typeof x.required !== "boolean"
    )
      throw new Error("Select a field type and required rule.");
    const field: FormField = {
      key,
      label: label(x.label, "field label", 120),
      type: x.type,
      required: x.required,
    };
    if (x.type === "number") {
      if (x.unit !== undefined && x.unit !== "")
        field.unit = label(x.unit, "unit", 40);
      for (const bound of ["min", "max"] as const) {
        if (x[bound] !== undefined && x[bound] !== null) {
          if (typeof x[bound] !== "number" || !Number.isFinite(x[bound]))
            throw new Error("Number bounds must be finite numbers.");
          field[bound] = x[bound];
        }
      }
      if (
        field.min !== undefined &&
        field.max !== undefined &&
        field.min > field.max
      )
        throw new Error("Minimum must not exceed maximum.");
    }
    if (x.type === "choice") {
      if (
        !Array.isArray(x.options) ||
        x.options.length < 2 ||
        x.options.length > 30
      )
        throw new Error("Choice fields need between 2 and 30 options.");
      const options: string[] = x.options.map((option: unknown) =>
        label(option, "choice option", 100),
      );
      if (new Set(options).size !== options.length)
        throw new Error("Choice options must be unique.");
      field.options = options;
    }
    return field;
  });
}
export function validateAnswers(fields: FormField[], input: unknown): Answers {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Invalid form answers.");
  const source = input as Record<string, unknown>;
  if (Object.keys(source).some((key) => !fields.some((f) => f.key === key)))
    throw new Error(
      "Answers contain fields outside the published form version.",
    );
  const result: Answers = {};
  for (const field of fields) {
    const raw = source[field.key];
    const value = typeof raw === "string" ? raw.trim() : raw;
    if (value === undefined || value === null || value === "") {
      if (field.required) throw new Error(`${field.label} is required.`);
      result[field.key] = null; // Missing stays unknown; never coerce to zero or false.
      continue;
    }
    let valid = false;
    if (field.type === "text")
      valid = typeof value === "string" && value.length <= 4000;
    if (field.type === "number")
      valid =
        typeof value === "number" &&
        Number.isFinite(value) &&
        (field.min === undefined || value >= field.min) &&
        (field.max === undefined || value <= field.max);
    if (field.type === "boolean") valid = typeof value === "boolean";
    if (field.type === "date") valid = validDate(value);
    if (field.type === "choice")
      valid = typeof value === "string" && !!field.options?.includes(value);
    if (!valid)
      throw new Error(
        `Enter a valid ${field.label}${field.unit ? ` (${field.unit})` : ""}.`,
      );
    result[field.key] = value as string | number | boolean;
  }
  return result;
}
export function answersFromInputs(
  fields: FormField[],
  values: Record<string, string>,
): Answers {
  const result: Answers = {};
  for (const field of fields) {
    const raw = values[field.key]?.trim() ?? "";
    result[field.key] =
      raw === ""
        ? null
        : field.type === "number"
          ? Number(raw)
          : field.type === "boolean"
            ? raw === "true"
              ? true
              : raw === "false"
                ? false
                : raw
            : raw;
  }
  return validateAnswers(fields, result);
}
