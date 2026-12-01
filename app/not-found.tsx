import Link from "next/link";

import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <LogoMark className="size-12 text-2xl" />
      <h1 className="mt-6 text-3xl font-semibold">Tej strony nie ma</h1>
      <p className="text-muted-foreground mt-2 max-w-sm leading-relaxed">
        Adres jest nieaktualny albo zawiera literówkę. Wróć na pulpit i wybierz stronę z menu.
      </p>
      <Button asChild className="mt-6">
        <Link href="/">Wróć na pulpit</Link>
      </Button>
    </main>
  );
}
