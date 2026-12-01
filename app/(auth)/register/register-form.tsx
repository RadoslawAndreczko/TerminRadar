"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, MailCheck } from "lucide-react";

import { AuthHeading } from "@/components/auth/auth-heading";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { applyFieldErrors } from "@/lib/forms";
import { registerSchema, type RegisterInput } from "@/lib/validations/auth";
import { register } from "../actions";

export function RegisterForm() {
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", password: "", confirmPassword: "" },
  });
  const [error, setError] = React.useState<string | null>(null);
  const [confirmationSentTo, setConfirmationSentTo] = React.useState<string | null>(null);

  async function onSubmit(values: RegisterInput) {
    setError(null);
    const result = await register(values);
    if (!result) return; // przekierowanie po sukcesie
    if (result.ok) {
      setConfirmationSentTo(values.email.trim());
    } else if (!applyFieldErrors(form, result.fieldErrors)) {
      setError(result.error);
    }
  }

  if (confirmationSentTo) {
    return (
      <>
        <div className="bg-success/15 text-success mb-6 grid size-12 place-items-center rounded-full">
          <MailCheck className="size-6" aria-hidden />
        </div>
        <AuthHeading
          title="Potwierdź adres e-mail"
          description={
            <>
              Wysłaliśmy link aktywacyjny na adres{" "}
              <strong className="text-foreground">{confirmationSentTo}</strong>. Kliknij go, a od razu
              trafisz do swojego konta.
            </>
          }
        />
        <p className="text-muted-foreground text-sm leading-relaxed">
          Nie widzisz wiadomości? Sprawdź folder spam albo oferty.
        </p>
      </>
    );
  }

  return (
    <>
      <AuthHeading
        title="Załóż konto"
        description="Konto jest bezpłatne. Po rejestracji ustawisz pierwszą obserwację terminów."
      />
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
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Imię</FormLabel>
                <FormControl>
                  <Input autoComplete="name" placeholder="Jan" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>E-mail</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" inputMode="email" placeholder="jan@przyklad.pl" {...field} />
                </FormControl>
                <FormDescription>Na ten adres wyślemy powiadomienia o terminach.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Hasło</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="new-password" {...field} />
                </FormControl>
                <FormDescription>Co najmniej 8 znaków, w tym litera i cyfra.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Powtórz hasło</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <SubmitButton pending={form.formState.isSubmitting} pendingLabel="Zakładanie konta…">
            Załóż konto
          </SubmitButton>
        </form>
      </Form>
    </>
  );
}
