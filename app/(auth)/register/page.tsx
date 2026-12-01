import type { Metadata } from "next";
import Link from "next/link";

import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Załóż konto" };

export default function RegisterPage() {
  return (
    <>
      <RegisterForm />
      <p className="text-muted-foreground mt-8 text-center text-sm">
        Masz już konto?{" "}
        <Link href="/login" className="text-primary font-semibold underline-offset-4 hover:underline">
          Zaloguj się
        </Link>
      </p>
    </>
  );
}
