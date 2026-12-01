import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

/** Przenosi błędy pól zwrócone przez Server Action do React Hook Form. */
export function applyFieldErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  fieldErrors: Record<string, string[] | undefined> | undefined,
) {
  if (!fieldErrors) return false;
  let applied = false;
  for (const [field, messages] of Object.entries(fieldErrors)) {
    if (messages?.length) {
      form.setError(field as Path<T>, { type: "server", message: messages[0] });
      applied = true;
    }
  }
  return applied;
}
