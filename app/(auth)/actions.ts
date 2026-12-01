"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { actionError, type ActionResult } from "@/lib/action-result";
import { DEFAULT_LOGIN_REDIRECT } from "@/lib/config";
import { authErrorMessage } from "@/lib/supabase/auth-errors";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl, safeRedirectPath } from "@/lib/utils/site-url";
import {
  loginSchema,
  magicLinkSchema,
  registerSchema,
  resetPasswordSchema,
  updatePasswordSchema,
  type LoginInput,
  type MagicLinkInput,
  type RegisterInput,
  type ResetPasswordInput,
  type UpdatePasswordInput,
} from "@/lib/validations/auth";

/**
 * Server Actions autentykacji.
 * Każda akcja waliduje dane ponownie na serwerze (nie ufamy przeglądarce)
 * i zwraca ActionResult albo przekierowuje po sukcesie.
 */

const INVALID_FORM = "Popraw zaznaczone pola.";

/** Link w e-mailu prowadzi na /auth/callback, który zakłada sesję. */
async function callbackUrl(next: string) {
  const siteUrl = await getSiteUrl();
  return `${siteUrl}/auth/callback?next=${encodeURIComponent(next)}`;
}

// --- Logowanie hasłem ---------------------------------------------------------
export async function loginWithPassword(
  input: LoginInput,
  next?: string | null,
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return actionError(INVALID_FORM, z.flattenError(parsed.error).fieldErrors);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return actionError(authErrorMessage(error));

  revalidatePath("/", "layout");
  redirect(safeRedirectPath(next, DEFAULT_LOGIN_REDIRECT));
}

// --- Logowanie linkiem z e-maila (magic link) --------------------------------
export async function sendMagicLink(
  input: MagicLinkInput,
  next?: string | null,
): Promise<ActionResult> {
  const parsed = magicLinkSchema.safeParse(input);
  if (!parsed.success) {
    return actionError(INVALID_FORM, z.flattenError(parsed.error).fieldErrors);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      // Nowy adres = nowe konto (profil tworzy trigger w bazie).
      shouldCreateUser: true,
      emailRedirectTo: await callbackUrl(safeRedirectPath(next, DEFAULT_LOGIN_REDIRECT)),
    },
  });
  if (error) return actionError(authErrorMessage(error));

  return { ok: true };
}

// --- Rejestracja --------------------------------------------------------------
export async function register(
  input: RegisterInput,
): Promise<ActionResult<{ needsEmailConfirmation: boolean }>> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return actionError(INVALID_FORM, z.flattenError(parsed.error).fieldErrors);
  }

  const { email, password, fullName } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName }, // trafia do profiles.full_name przez trigger
      emailRedirectTo: await callbackUrl(DEFAULT_LOGIN_REDIRECT),
    },
  });
  if (error) return actionError(authErrorMessage(error));

  // Przy włączonym potwierdzaniu e-maili Supabase nie zwraca błędu dla
  // istniejącego adresu, tylko użytkownika bez tożsamości.
  if (data.user && data.user.identities?.length === 0) {
    return actionError(authErrorMessage({ code: "user_already_exists" }));
  }

  // Potwierdzanie e-maili wyłączone → sesja od razu, wchodzimy do aplikacji.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect(DEFAULT_LOGIN_REDIRECT);
  }

  return { ok: true, data: { needsEmailConfirmation: true } };
}

// --- Reset hasła: wysłanie linku ----------------------------------------------
export async function requestPasswordReset(input: ResetPasswordInput): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return actionError(INVALID_FORM, z.flattenError(parsed.error).fieldErrors);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: await callbackUrl("/update-password"),
  });

  // Celowo nie zdradzamy, czy konto istnieje — pokazujemy tylko limit wysyłek.
  if (error && (error.status === 429 || error.code?.startsWith("over_"))) {
    return actionError(authErrorMessage(error));
  }

  return { ok: true };
}

// --- Reset hasła: ustawienie nowego (użytkownik ma już sesję z linku) --------
export async function updatePassword(input: UpdatePasswordInput): Promise<ActionResult> {
  const parsed = updatePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return actionError(INVALID_FORM, z.flattenError(parsed.error).fieldErrors);
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) {
    return actionError("Link do zmiany hasła wygasł. Wyślij nowy.");
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return actionError(authErrorMessage(error));

  revalidatePath("/", "layout");
  return { ok: true };
}

// --- Wylogowanie --------------------------------------------------------------
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
