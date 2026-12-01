"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, MailCheck } from "lucide-react";

import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { applyFieldErrors } from "@/lib/forms";
import {
  loginSchema,
  magicLinkSchema,
  type LoginInput,
  type MagicLinkInput,
} from "@/lib/validations/auth";
import { loginWithPassword, sendMagicLink } from "../actions";

type Method = "password" | "magic-link";

export function LoginForm({ next }: { next: string | null }) {
  const [method, setMethod] = React.useState<Method>("password");

  const passwordForm = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const magicForm = useForm<MagicLinkInput>({
    resolver: zodResolver(magicLinkSchema),
    defaultValues: { email: "" },
  });

  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [magicError, setMagicError] = React.useState<string | null>(null);
  const [magicSentTo, setMagicSentTo] = React.useState<string | null>(null);

  // Przy zmianie metody przenosimy wpisany e-mail, żeby nie wpisywać go drugi raz.
  function switchMethod(value: string) {
    const nextMethod = value as Method;
    if (nextMethod === "magic-link" && !magicForm.getValues("email")) {
      magicForm.setValue("email", passwordForm.getValues("email"));
    }
    if (nextMethod === "password" && !passwordForm.getValues("email")) {
      passwordForm.setValue("email", magicForm.getValues("email"));
    }
    setMethod(nextMethod);
  }

  async function onPasswordSubmit(values: LoginInput) {
    setPasswordError(null);
    // Po sukcesie akcja przekierowuje — wynik wraca tylko przy błędzie.
    const result = await loginWithPassword(values, next);
    if (result && !result.ok) {
      if (!applyFieldErrors(passwordForm, result.fieldErrors)) setPasswordError(result.error);
    }
  }

  async function onMagicSubmit(values: MagicLinkInput) {
    setMagicError(null);
    const result = await sendMagicLink(values, next);
    if (result.ok) {
      setMagicSentTo(values.email.trim());
    } else if (!applyFieldErrors(magicForm, result.fieldErrors)) {
      setMagicError(result.error);
    }
  }

  return (
    <Tabs value={method} onValueChange={switchMethod} className="gap-6">
      <TabsList className="w-full">
        <TabsTrigger value="password">Hasło</TabsTrigger>
        <TabsTrigger value="magic-link">Link na e-mail</TabsTrigger>
      </TabsList>

      {/* --- Logowanie hasłem --- */}
      <TabsContent value="password">
        <Form {...passwordForm}>
          <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="grid gap-5" noValidate>
            {passwordError ? (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription>{passwordError}</AlertDescription>
              </Alert>
            ) : null}

            <FormField
              control={passwordForm.control}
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
            <FormField
              control={passwordForm.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Hasło</FormLabel>
                    <Link
                      href="/reset-password"
                      className="text-primary text-sm font-medium underline-offset-4 hover:underline"
                    >
                      Nie pamiętasz hasła?
                    </Link>
                  </div>
                  <FormControl>
                    <PasswordInput autoComplete="current-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <SubmitButton pending={passwordForm.formState.isSubmitting} pendingLabel="Logowanie…">
              Zaloguj się
            </SubmitButton>
          </form>
        </Form>
      </TabsContent>

      {/* --- Magic link --- */}
      <TabsContent value="magic-link">
        {magicSentTo ? (
          <div className="grid gap-5">
            <Alert variant="success">
              <MailCheck />
              <AlertTitle>Sprawdź skrzynkę</AlertTitle>
              <AlertDescription>
                <p>
                  Wysłaliśmy link do logowania na adres <strong className="text-foreground">{magicSentTo}</strong>.
                  Otwórz go w tej przeglądarce.
                </p>
              </AlertDescription>
            </Alert>
            <Button variant="outline" onClick={() => setMagicSentTo(null)}>
              Wyślij link ponownie
            </Button>
          </div>
        ) : (
          <Form {...magicForm}>
            <form onSubmit={magicForm.handleSubmit(onMagicSubmit)} className="grid gap-5" noValidate>
              {magicError ? (
                <Alert variant="destructive">
                  <CircleAlert />
                  <AlertDescription>{magicError}</AlertDescription>
                </Alert>
              ) : null}

              <FormField
                control={magicForm.control}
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
              <p className="text-muted-foreground -mt-1 text-sm leading-relaxed">
                Wyślemy jednorazowy link — klikasz i jesteś zalogowany, bez hasła.
              </p>
              <SubmitButton pending={magicForm.formState.isSubmitting} pendingLabel="Wysyłanie…">
                Wyślij link
              </SubmitButton>
            </form>
          </Form>
        )}
      </TabsContent>
    </Tabs>
  );
}
