import { z } from "zod";

/**
 * Schematy walidacji formularzy logowania. Te same schematy działają
 * w przeglądarce (React Hook Form) i na serwerze (Server Actions),
 * więc reguły nigdy się nie rozjadą.
 */

const email = z
  .string()
  .trim()
  .min(1, "Podaj adres e-mail.")
  .max(254, "Adres e-mail jest za długi.")
  .pipe(z.email("Wpisz poprawny adres e-mail, np. jan@przyklad.pl."));

// Supabase (bcrypt) ucina hasła po 72 bajtach — ograniczamy długość jawnie.
const newPassword = z
  .string()
  .min(8, "Hasło musi mieć co najmniej 8 znaków.")
  .max(72, "Hasło może mieć maksymalnie 72 znaki.")
  .regex(/[A-Za-zĄąĆćĘęŁłŃńÓóŚśŹźŻż]/, "Hasło musi zawierać co najmniej jedną literę.")
  .regex(/\d/, "Hasło musi zawierać co najmniej jedną cyfrę.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Podaj hasło."),
});

export const magicLinkSchema = z.object({
  email,
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Podaj imię (co najmniej 2 znaki).")
      .max(120, "Imię może mieć maksymalnie 120 znaków."),
    email,
    password: newPassword,
    confirmPassword: z.string().min(1, "Powtórz hasło."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Hasła nie są takie same.",
    path: ["confirmPassword"],
  });

export const resetPasswordSchema = z.object({
  email,
});

export const updatePasswordSchema = z
  .object({
    password: newPassword,
    confirmPassword: z.string().min(1, "Powtórz hasło."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Hasła nie są takie same.",
    path: ["confirmPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type MagicLinkInput = z.infer<typeof magicLinkSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;
