import type { Metadata } from "next";
import Link from "next/link";
import { CircleAlert, CircleCheck } from "lucide-react";

import { AuthHeading } from "@/components/auth/auth-heading";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Logowanie" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; deleted?: string }>;
}) {
  const { next, error, deleted } = await searchParams;

  return (
    <>
      <AuthHeading title="Zaloguj się" description="Sprawdź swoje obserwacje i znalezione terminy." />

      {error === "link" ? (
        <Alert variant="destructive" className="mb-6">
          <CircleAlert />
          <AlertDescription>
            Link wygasł albo został już użyty. Zaloguj się ponownie albo wyślij nowy link.
          </AlertDescription>
        </Alert>
      ) : null}

      {deleted ? (
        <Alert variant="success" className="mb-6">
          <CircleCheck />
          <AlertDescription>Konto zostało usunięte razem ze wszystkimi danymi.</AlertDescription>
        </Alert>
      ) : null}

      <LoginForm next={next ?? null} />

      <p className="text-muted-foreground mt-8 text-center text-sm">
        Nie masz konta?{" "}
        <Link href="/register" className="text-primary font-semibold underline-offset-4 hover:underline">
          Załóż konto
        </Link>
      </p>
    </>
  );
}
