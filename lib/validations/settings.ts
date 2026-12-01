import { z } from "zod";

export const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Podaj imię (co najmniej 2 znaki).")
    .max(120, "Imię może mieć maksymalnie 120 znaków."),
});

export type ProfileInput = z.infer<typeof profileSchema>;

/** Potwierdzenie usunięcia konta — użytkownik przepisuje słowo. */
export const DELETE_CONFIRMATION_WORD = "USUŃ";
