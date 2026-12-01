"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";

import { createMonitor, updateMonitor } from "@/app/(dashboard)/monitors/actions";
import { SubmitButton } from "@/components/auth/submit-button";
import { WordCenterPicker } from "@/components/monitors/word-center-picker";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioCard, RadioGroup } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CATEGORIES, EXAM_TYPE_PREFERENCES, WEEKDAYS, WORKDAYS } from "@/lib/constants/exam";
import { applyFieldErrors } from "@/lib/forms";
import { addDaysKey, todayKey } from "@/lib/utils/dates";
import {
  monitorFormSchema,
  suggestMonitorName,
  type MonitorFormValues,
} from "@/lib/validations/monitor";

/** Sekcja formularza z nagłówkiem. */
function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-5 border-b pb-8 last:border-b-0 last:pb-0">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        {description ? <p className="text-muted-foreground mt-1 text-sm">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function MonitorForm({
  mode,
  monitorId,
  defaultValues,
}: {
  mode: "create" | "edit";
  monitorId?: string;
  defaultValues: MonitorFormValues;
}) {
  const router = useRouter();
  const [error, setError] = React.useState<string | null>(null);
  const form = useForm<MonitorFormValues>({
    resolver: zodResolver(monitorFormSchema),
    defaultValues,
  });

  const [examType, category, organizationIds, anyTime] = useWatch({
    control: form.control,
    name: ["examType", "category", "organizationIds", "anyTime"],
  });
  const namePlaceholder = suggestMonitorName({ examType, category, organizationIds }) || "np. Praktyka B — Kraków";
  const today = todayKey();

  async function onSubmit(values: MonitorFormValues) {
    setError(null);
    const result =
      mode === "create" ? await createMonitor(values) : await updateMonitor(monitorId!, values);

    if (!result.ok) {
      if (!applyFieldErrors(form, result.fieldErrors)) setError(result.error);
      return;
    }
    toast.success(mode === "create" ? "Obserwacja dodana" : "Zmiany zapisane");
    router.push("/monitors");
    router.refresh();
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-8" noValidate>
        {error ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <Section title="Ośrodki" description="Wybierz WORD-y, w których możesz zdawać. Im więcej, tym większa szansa.">
          <FormField
            control={form.control}
            name="organizationIds"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Ośrodki WORD</FormLabel>
                <FormControl>
                  <WordCenterPicker value={field.value} onChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Section>

        <Section title="Egzamin">
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem className="sm:max-w-xs">
                <FormLabel>Kategoria prawa jazdy</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Wybierz kategorię" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        <span className="font-semibold">{c.label}</span>
                        <span className="text-muted-foreground">{c.description}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="examType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Typ egzaminu</FormLabel>
                <FormControl>
                  <RadioGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    className="grid-cols-1 sm:grid-cols-3"
                    aria-label="Typ egzaminu"
                  >
                    {EXAM_TYPE_PREFERENCES.map((option) => (
                      <RadioCard key={option.value} value={option.value}>
                        <span className="font-semibold">{option.label}</span>
                        <span className="text-muted-foreground text-sm">{option.hint}</span>
                      </RadioCard>
                    ))}
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Section>

        <Section title="Kiedy" description="Powiadomimy cię tylko o terminach, które spełniają wszystkie warunki.">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="dateFrom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Od dnia</FormLabel>
                  <FormControl>
                    <Input type="date" min={mode === "create" ? today : undefined} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="dateTo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Do dnia</FormLabel>
                  <FormControl>
                    <Input type="date" min={today} max={addDaysKey(today, 366)} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="weekdays"
            render={({ field }) => (
              <FormItem>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <FormLabel>Dni tygodnia</FormLabel>
                  <div className="flex gap-1">
                    <Button type="button" variant="ghost" size="sm" onClick={() => field.onChange(WORKDAYS)}>
                      Dni robocze
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => field.onChange([])}>
                      Każdy dzień
                    </Button>
                  </div>
                </div>
                <FormControl>
                  <ToggleGroup
                    type="multiple"
                    value={field.value.map(String)}
                    onValueChange={(values) => field.onChange(values.map(Number).sort())}
                    aria-label="Dni tygodnia"
                  >
                    {WEEKDAYS.map((day) => (
                      <ToggleGroupItem key={day.value} value={String(day.value)} aria-label={day.long}>
                        {day.short}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </FormControl>
                <FormDescription>
                  {field.value.length === 0 ? "Nic nie zaznaczono — pasuje każdy dzień." : "Szukamy tylko w zaznaczone dni."}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="anyTime"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between gap-4 rounded-lg border p-4">
                <div className="grid gap-1">
                  <FormLabel>Dowolna godzina</FormLabel>
                  <FormDescription>Wyłącz, żeby ustawić przedział godzin.</FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />

          {!anyTime ? (
            <div className="grid grid-cols-2 gap-5 sm:max-w-sm">
              <FormField
                control={form.control}
                name="hoursFrom"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Od godziny</FormLabel>
                    <FormControl>
                      <Input type="time" step={900} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="hoursTo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Do godziny</FormLabel>
                    <FormControl>
                      <Input type="time" step={900} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          ) : null}
        </Section>

        <Section title="Nazwa i status">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nazwa obserwacji</FormLabel>
                <FormControl>
                  <Input placeholder={namePlaceholder} maxLength={100} {...field} />
                </FormControl>
                <FormDescription>Zostaw puste, a użyjemy nazwy z podpowiedzi.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between gap-4 rounded-lg border p-4">
                <div className="grid gap-1">
                  <FormLabel>Obserwacja aktywna</FormLabel>
                  <FormDescription>Wstrzymanej obserwacji nie sprawdzamy, dopóki jej nie wznowisz.</FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />
        </Section>

        <div className="bg-background/95 sticky bottom-16 z-30 -mx-4 flex flex-col-reverse gap-2 border-t px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:justify-end sm:border-0 sm:bg-transparent sm:p-0 md:bottom-0">
          <Button asChild variant="outline" size="lg">
            <Link href="/monitors">Anuluj</Link>
          </Button>
          <SubmitButton
            pending={form.formState.isSubmitting}
            pendingLabel="Zapisywanie…"
            className="sm:w-auto"
          >
            {mode === "create" ? "Dodaj obserwację" : "Zapisz zmiany"}
          </SubmitButton>
        </div>
      </form>
    </Form>
  );
}
