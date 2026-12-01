"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, MailCheck } from "lucide-react";

import { AuthHeading } from "@/components/auth/auth-heading";
import { SubmitButton } from "@/components/auth/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { applyFieldErrors } from "@/lib/forms";
import { resetPasswordSchema, type ResetPasswordInput } from "@/lib/validations/auth";
import { requestPasswordReset } from "../actions";

export function ResetPasswordForm() {
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email: "" },
  });
  const [error, setError] = React.useState<string | null>(null);
  const [sentTo, setSentTo] = React.useState<string | null>(null);

  async function onSubmit(values: ResetPasswordInput) {
    setError(null);
    const result = await requestPasswordReset(values);
    if (result.ok) {
      setSentTo(values.email.trim());
    } else if (!applyFieldErrors(form, result.fieldErrors)) {
      setError(result.error);
    }
  }

  return (
    <>
      <AuthHeading
        title="Ustaw nowe hasło"
        description="Podaj e-mail konta. Wyślemy link, pod którym ustawisz nowe hasło."
      />

      {sentTo ? (
        <Alert variant="success">
          <MailCheck />
          <AlertTitle>Sprawdź skrzynkę</AlertTitle>
          <AlertDescription>
            <p>
              Jeśli konto z adresem <strong className="text-foreground">{sentTo}</strong> istnieje, link
              do zmiany hasła jest już w drodze. Ważny jest przez godzinę.
            </p>
          </AlertDescription>
        </Alert>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-5" noValidate>
            {error ? (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>E-mail</FormLabel>
                  <FormControl>
                    <Input type="email" autoComplete="email" inputMode="email" placeholder="jan@przyklad.pl" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <SubmitButton pending={form.formState.isSubmitting} pendingLabel="Wysyłanie…">
              Wyślij link
            </SubmitButton>
          </form>
        </Form>
      )}
    </>
  );
}
