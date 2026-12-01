"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/** Jasny motyw domyślnie; ciemny do włączenia w menu użytkownika. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}
