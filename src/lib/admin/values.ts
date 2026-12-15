import type { Row } from "./data";
import { toDateInput } from "./format";
import type { Field } from "./schema";

/** Stored values as the form's inputs take them. */
export function formValues(fields: Field[], row?: Row): Record<string, string | boolean> {
  return Object.fromEntries(
    fields.map((field) => {
      const value = row?.[field.name] ?? null;
      if (field.kind === "boolean") return [field.name, value === true];
      if (value === null) return [field.name, ""];
      if (field.kind === "list") return [field.name, (value as string[]).join("\n")];
      if (field.kind === "date") return [field.name, toDateInput(String(value))];
      return [field.name, String(value)];
    }),
  );
}

/** A value in a proposal, in words: the name of a choice, not its code. */
export function readable(field: Field, value: unknown, options: Record<string, { value: string; label: string }[]>): string {
  if (value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length)) return "(empty)";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.join("\n");
  const choice = (field.options ?? options[field.name])?.find((option) => option.value === value);
  if (choice) return choice.label;
  return field.kind === "date" ? toDateInput(String(value)) : String(value);
}
