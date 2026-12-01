"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { actionError, type ActionResult } from "@/lib/action-result";
import { createAdminClient } from "@/lib/supabase/admin";
import { authErrorMessage } from "@/lib/supabase/auth-errors";
import { createClient } from "@/lib/supabase/server";
import { updatePasswordSchema, type UpdatePasswordInput } from "@/lib/validations/auth";
import { DELETE_CONFIRMATION_WORD, profileSchema, type ProfileInput } from "@/lib/validations/settings";

async function currentUserId() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: data?.claims?.sub ?? null };
}

// --- Profil --------------------------------------------------------------------
export async function updateProfile(input: ProfileInput): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return actionError("Popraw zaznaczone pola.", z.flattenError(parsed.error).fieldErrors);

  const { supabase, userId } = await currentUserId();
  if (!userId) return actionError("Sesja wygasła. Zaloguj się ponownie.");

  const { error } = await supabase.from("profiles").update({ full_name: parsed.data.fullName }).eq("id", userId);
  if (error) return actionError("Nie udało się zapisać profilu. Spróbuj ponownie.");

  revalidatePath("/", "layout");
  return { ok: true, message: "Profil zapisany" };
}

// --- Powiadomienia e-mail -----------------------------------------------------
export async function setEmailNotifications(enabled: boolean): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return actionError("Sesja wygasła. Zaloguj się ponownie.");

  const { error } = await supabase
    .from("profiles")
    .update({ email_notifications: Boolean(enabled) })
    .eq("id", userId);
  if (error) return actionError("Nie udało się zapisać ustawienia. Spróbuj ponownie.");

  revalidatePath("/settings");
  return { ok: true, message: enabled ? "E-maile o terminach włączone" : "E-maile o terminach wyłączone" };
}

// --- Zmiana hasła --------------------------------------------------------------
export async function changePassword(input: UpdatePasswordInput): Promise<ActionResult> {
  const parsed = updatePasswordSchema.safeParse(input);
  if (!parsed.success) return actionError("Popraw zaznaczone pola.", z.flattenError(parsed.error).fieldErrors);

  const { supabase, userId } = await currentUserId();
  if (!userId) return actionError("Sesja wygasła. Zaloguj się ponownie.");

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return actionError(authErrorMessage(error));

  return { ok: true, message: "Hasło zmienione" };
}

// --- Usunięcie konta -----------------------------------------------------------
export async function deleteAccount(confirmation: string): Promise<ActionResult> {
  if (confirmation.trim().toUpperCase() !== DELETE_CONFIRMATION_WORD) {
    return actionError(`Wpisz ${DELETE_CONFIRMATION_WORD}, żeby potwierdzić.`);
  }

  const { supabase, userId } = await currentUserId();
  if (!userId) return actionError("Sesja wygasła. Zaloguj się ponownie.");

  // Usunięcie użytkownika w Auth kasuje kaskadowo profil, obserwacje, terminy i powiadomienia.
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) {
    console.error("[settings] deleteUser", error);
    return actionError("Nie udało się usunąć konta. Spróbuj ponownie.");
  }

  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login?deleted=1");
}
