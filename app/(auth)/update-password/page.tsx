import type { Metadata } from "next";

import { AuthHeading } from "@/components/auth/auth-heading";
import { requireUser } from "@/lib/auth";
import { UpdatePasswordForm } from "./update-password-form";

export const metadata: Metadata = { title: "Nowe hasło" };

/** Tu prowadzi link z e-maila resetującego hasło (sesja jest już założona). */
export default async function UpdatePasswordPage() {
  const user = await requireUser();

  return (
    <>
      <AuthHeading
        title="Wpisz nowe hasło"
        description={
          <>
            Zmieniasz hasło do konta <strong className="text-foreground">{user.email}</strong>.
          </>
        }
      />
      <UpdatePasswordForm />
    </>
  );
}
