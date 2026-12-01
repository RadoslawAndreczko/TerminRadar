import { BrandPanel } from "@/components/auth/brand-panel";
import { Logo } from "@/components/brand/logo";

/** Układ ekranów logowania: panel marki (desktop) + formularz. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <BrandPanel />
      <main className="flex flex-col px-5 py-8 sm:px-8 lg:justify-center lg:px-12">
        <Logo className="mb-10 lg:hidden" />
        <div className="mx-auto w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
