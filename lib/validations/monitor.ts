import { z } from "zod";

import {
  CATEGORY_VALUES,
  EXAM_TYPE_LABELS,
  MAX_CENTERS_PER_MONITOR,
  MAX_RANGE_DAYS,
  categoryLabel,
} from "@/lib/constants/exam";
import { WORD_CENTER_IDS, wordCenterName } from "@/lib/data/word-centers";
import { diffDaysKey, todayKey } from "@/lib/utils/dates";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Formularz obserwacji. Ten sam schemat waliduje dane w przeglądarce
 * i ponownie w Server Action.
 */
export const monitorFormSchema = z
  .object({
    // Puste = nazwa wygenerowana automatycznie (suggestMonitorName)
    name: z.string().trim().max(100, "Nazwa może mieć maksymalnie 100 znaków."),
    organizationIds: z
      .array(z.number().int())
      .min(1, "Wybierz co najmniej jeden ośrodek WORD.")
      .max(MAX_CENTERS_PER_MONITOR, `Możesz wybrać maksymalnie ${MAX_CENTERS_PER_MONITOR} ośrodków.`)
      .refine((ids) => ids.every((id) => WORD_CENTER_IDS.has(id)), "Lista zawiera nieznany ośrodek."),
    category: z.enum(CATEGORY_VALUES, { error: "Wybierz kategorię prawa jazdy." }),
    examType: z.enum(["theory", "practice", "both"], { error: "Wybierz typ egzaminu." }),
    dateFrom: z.string().regex(DATE_RE, "Podaj datę początkową."),
    dateTo: z.string().regex(DATE_RE, "Podaj datę końcową."),
    weekdays: z.array(z.number().int().min(1).max(7)),
    anyTime: z.boolean(),
    hoursFrom: z.string(),
    hoursTo: z.string(),
    isActive: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (values.dateTo < values.dateFrom) {
      ctx.addIssue({
        code: "custom",
        path: ["dateTo"],
        message: "Data końcowa nie może być wcześniejsza niż początkowa.",
      });
    } else if (values.dateTo < todayKey()) {
      ctx.addIssue({
        code: "custom",
        path: ["dateTo"],
        message: "Ten zakres dat już minął. Wybierz przyszłe daty.",
      });
    } else if (diffDaysKey(values.dateFrom, values.dateTo) > MAX_RANGE_DAYS) {
      ctx.addIssue({
        code: "custom",
        path: ["dateTo"],
        message: "Zakres dat może obejmować maksymalnie rok.",
      });
    }

    if (!values.anyTime) {
      if (!TIME_RE.test(values.hoursFrom)) {
        ctx.addIssue({ code: "custom", path: ["hoursFrom"], message: "Podaj godzinę początkową." });
      }
      if (!TIME_RE.test(values.hoursTo)) {
        ctx.addIssue({ code: "custom", path: ["hoursTo"], message: "Podaj godzinę końcową." });
      } else if (TIME_RE.test(values.hoursFrom) && values.hoursFrom >= values.hoursTo) {
        ctx.addIssue({
          code: "custom",
          path: ["hoursTo"],
          message: "Godzina końcowa musi być późniejsza niż początkowa.",
        });
      }
    }
  });

export type MonitorFormValues = z.infer<typeof monitorFormSchema>;

/** Propozycja nazwy, gdy użytkownik nie wpisze własnej: „Praktyka B — WORD Kraków +2” */
export function suggestMonitorName(values: Pick<MonitorFormValues, "examType" | "category" | "organizationIds">) {
  const type = EXAM_TYPE_LABELS[values.examType];
  const category = categoryLabel(values.category);
  const [first, ...rest] = values.organizationIds;
  const place = first ? wordCenterName(first) + (rest.length ? ` +${rest.length}` : "") : "";
  return [`${type} ${category}`, place].filter(Boolean).join(" — ");
}
