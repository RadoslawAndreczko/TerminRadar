import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Reset hasła" };

export default function ResetPasswordPage() {
  return (
    <>
      <ResetPasswordForm />
      <Link
        href="/login"
        className="text-muted-foreground hover:text-foreground mt-8 inline-flex items-center gap-1.5 text-sm font-medium"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Wróć do logowania
      </Link>
    </>
  );
}
