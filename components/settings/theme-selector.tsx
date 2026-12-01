"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";

import { RadioCard, RadioGroup } from "@/components/ui/radio-group";

const OPTIONS = [
  { value: "light", label: "Jasny", icon: Sun },
  { value: "dark", label: "Ciemny", icon: Moon },
  { value: "system", label: "Jak w systemie", icon: Monitor },
] as const;

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  return (
    <RadioGroup
      value={mounted ? theme : undefined}
      onValueChange={setTheme}
      className="max-w-md grid-cols-3"
      aria-label="Motyw"
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <RadioCard key={value} value={value} className="items-center gap-1.5 py-4">
          <Icon className="size-5" aria-hidden />
          <span className="text-sm font-medium">{label}</span>
        </RadioCard>
      ))}
    </RadioGroup>
  );
}
