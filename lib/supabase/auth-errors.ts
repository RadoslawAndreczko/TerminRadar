/**
 * Tłumaczy błędy Supabase Auth na komunikaty po polsku.
 * Kody: https://supabase.com/docs/guides/auth/debugging/error-codes
 */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "Nieprawidłowy e-mail lub hasło.",
  email_not_confirmed:
    "Najpierw potwierdź adres e-mail — link wysłaliśmy po rejestracji.",
  user_already_exists: "Konto z tym adresem e-mail już istnieje. Zaloguj się.",
  email_exists: "Konto z tym adresem e-mail już istnieje. Zaloguj się.",
  weak_password: "Hasło jest zbyt słabe. Użyj dłuższego hasła z literami i cyframi.",
  same_password: "Nowe hasło musi różnić się od obecnego.",
  over_email_send_rate_limit:
    "Wysłaliśmy już kilka e-maili na ten adres. Odczekaj kilka minut i spróbuj ponownie.",
  over_request_rate_limit: "Zbyt wiele prób. Odczekaj chwilę i spróbuj ponownie.",
  signup_disabled: "Rejestracja nowych kont jest chwilowo wyłączona.",
  email_address_invalid: "Ten adres e-mail nie jest obsługiwany. Użyj innego.",
  otp_expired: "Link wygasł lub został już użyty. Wyślij nowy.",
  session_not_found: "Sesja wygasła. Zaloguj się ponownie.",
  reauthentication_needed: "Ze względów bezpieczeństwa zaloguj się ponownie.",
};

/** Wystarczy kod i status — pasuje do AuthError z supabase-js. */
type AuthErrorLike = { code?: string; status?: number };

export function authErrorMessage(error: AuthErrorLike | null | undefined) {
  if (!error) return "Coś poszło nie tak. Spróbuj ponownie.";
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  if (error.status === 429) return MESSAGES.over_request_rate_limit;
  return "Coś poszło nie tak. Spróbuj ponownie za chwilę.";
}
