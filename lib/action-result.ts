/**
 * Wspólny kształt odpowiedzi Server Actions — formularz zawsze wie,
 * czy pokazać sukces, błąd ogólny, czy błędy konkretnych pól.
 */
export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

export function actionError(
  error: string,
  fieldErrors?: Record<string, string[] | undefined>,
): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}
