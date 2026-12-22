export type Language = "en" | "fr";
export type Parameters = Record<string, string | number>;
type Pattern = {
  expression: RegExp;
  names: string[];
  message: string;
  prefix: string;
};
const patterns = new WeakMap<object, Pattern[]>();

function messagePatterns(catalog: Readonly<Record<string, string>>) {
  let result = patterns.get(catalog);
  if (result) return result;
  result = Object.keys(catalog)
    .filter((key) => /\{\w+\}/.test(key))
    .sort(
      (a, b) =>
        b.replace(/\{\w+\}/g, "").length - a.replace(/\{\w+\}/g, "").length,
    )
    .map((key) => {
      const parts = key.split(/\{(\w+)\}/g);
      const names: string[] = [];
      const source = parts
        .map((part, i) => {
          if (i % 2) {
            names.push(part);
            return "(.*?)";
          }
          return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        })
        .join("");
      return {
        expression: new RegExp(`^${source}$`, "su"),
        names,
        message: catalog[key],
        prefix: parts[0],
      };
    });
  patterns.set(catalog, result);
  return result;
}

export function isLanguage(value: unknown): value is Language {
  return value === "en" || value === "fr";
}

export function translate(
  language: Language,
  catalog: Readonly<Record<string, string>>,
  source: string,
  parameters: Parameters = {},
): string {
  let message = source;
  let values = parameters;
  if (language === "fr") {
    if (Object.hasOwn(catalog, source)) message = catalog[source];
    else
      for (const pattern of messagePatterns(catalog)) {
        if (!source.startsWith(pattern.prefix)) continue;
        const match = pattern.expression.exec(source);
        if (!match) continue;
        message = pattern.message;
        values = {
          ...Object.fromEntries(
            pattern.names.map((name, i) => [name, match[i + 1]]),
          ),
          ...parameters,
        };
        break;
      }
  }
  return message.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : placeholder,
  );
}

export function pluralSource(
  language: Language,
  one: string,
  other: string,
  count: number,
) {
  return new Intl.PluralRules(language).select(count) === "one" ? one : other;
}
