"use client";

import * as React from "react";
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

/**
 * Grupa przełączników (np. dni tygodnia). Uproszczona wersja shadcn/ui —
 * zaznaczony element dostaje kolor marki.
 */
function ToggleGroup({ className, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Root>) {
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      className={cn("flex flex-wrap items-center gap-1.5", className)}
      {...props}
    />
  );
}

function ToggleGroupItem({ className, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      className={cn(
        "bg-card hover:bg-accent focus-visible:border-ring focus-visible:ring-ring/50 data-[state=on]:bg-primary data-[state=on]:border-primary data-[state=on]:text-primary-foreground inline-flex h-10 min-w-11 items-center justify-center rounded-md border px-3 text-sm font-semibold transition-[color,background-color,box-shadow] outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { ToggleGroup, ToggleGroupItem };
