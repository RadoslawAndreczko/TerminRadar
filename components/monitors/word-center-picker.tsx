"use client";

import * as React from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MAX_CENTERS_PER_MONITOR } from "@/lib/constants/exam";
import { wordCenterName, wordCentersByVoivodeship } from "@/lib/data/word-centers";
import { cn } from "@/lib/utils";
import { plural } from "@/lib/utils/format";

const GROUPS = wordCentersByVoivodeship();

/** "Łódź" → "lodz" — wyszukiwanie działa bez polskich znaków i bez wielkości liter. */
function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[łŁ]/g, "l")
    .toLowerCase();
}

/**
 * Dopasowanie fragmentu tekstu (zamiast domyślnego „rozmytego” w cmdk, które dla
 * „lodz” podpowiadało też Zieloną Górę). Szukamy w nazwie, mieście i województwie.
 */
function filterCenters(value: string, search: string, keywords?: string[]) {
  const query = normalize(search.trim());
  if (!query) return 1;
  const name = normalize(value);
  if (name.includes(query)) return name.replace(/^(word|mord|dord) /, "").startsWith(query) ? 1 : 0.8;
  return (keywords ?? []).some((k) => normalize(k).includes(query)) ? 0.5 : 0;
}

/** Wybór wielu ośrodków WORD z wyszukiwarką, pogrupowany po województwach. */
export function WordCenterPicker({
  value,
  onChange,
  id,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: {
  value: number[];
  onChange: (ids: number[]) => void;
  // Te atrybuty przekazuje FormControl (powiązanie z etykietą i komunikatem błędu)
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const selected = React.useMemo(() => new Set(value), [value]);
  const limitReached = value.length >= MAX_CENTERS_PER_MONITOR;

  function toggle(centerId: number) {
    if (selected.has(centerId)) {
      onChange(value.filter((v) => v !== centerId));
    } else if (!limitReached) {
      onChange([...value, centerId]);
    }
  }

  return (
    <div className="grid gap-3">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={ariaInvalid}
            aria-describedby={ariaDescribedBy}
            className="bg-card h-10 w-full justify-between px-3 font-normal"
          >
            <span className={cn(value.length === 0 && "text-muted-foreground")}>
              {value.length === 0
                ? "Wybierz ośrodki"
                : `Wybrano: ${plural(value.length, "ośrodek", "ośrodki", "ośrodków")}`}
            </span>
            <ChevronsUpDown className="opacity-50" aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-0" align="start">
          <Command filter={filterCenters}>
            <CommandInput placeholder="Szukaj miasta lub województwa…" />
            <CommandList className="max-h-72">
              <CommandEmpty>Nie znaleziono ośrodka.</CommandEmpty>
              {GROUPS.map((group) => (
                <CommandGroup key={group.voivodeship} heading={group.voivodeship}>
                  {group.centers.map((center) => {
                    const isSelected = selected.has(center.id);
                    return (
                      <CommandItem
                        key={center.id}
                        value={center.name}
                        keywords={[center.city, center.voivodeship]}
                        disabled={!isSelected && limitReached}
                        onSelect={() => toggle(center.id)}
                      >
                        <span
                          className={cn(
                            "grid size-4 place-items-center rounded-[4px] border",
                            isSelected ? "bg-primary border-primary text-primary-foreground" : "border-input",
                          )}
                          aria-hidden
                        >
                          {isSelected ? <Check className="size-3" strokeWidth={3} /> : null}
                        </span>
                        {center.name}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
          {limitReached ? (
            <p className="text-muted-foreground border-t px-3 py-2 text-xs">
              Osiągnięto limit {MAX_CENTERS_PER_MONITOR} ośrodków w jednej obserwacji.
            </p>
          ) : null}
        </PopoverContent>
      </Popover>

      {value.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Wybrane ośrodki">
          {value.map((centerId) => (
            <li key={centerId}>
              <span className="bg-accent text-accent-foreground inline-flex h-8 items-center gap-1 rounded-md pr-1 pl-2.5 text-sm font-medium">
                {wordCenterName(centerId)}
                <button
                  type="button"
                  onClick={() => toggle(centerId)}
                  className="hover:bg-primary/10 focus-visible:ring-ring/50 grid size-6 place-items-center rounded outline-none focus-visible:ring-[3px]"
                  aria-label={`Usuń ${wordCenterName(centerId)}`}
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
