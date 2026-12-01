import type { AvailableSlot, SlotProvider } from "../types";
import { MockSlotProvider } from "./mock";

/**
 * Źródło wyłączone — nic nie zwraca. Domyślne na produkcji, dopóki
 * nie podłączysz prawdziwego źródła terminów.
 */
class DisabledSlotProvider implements SlotProvider {
  readonly id = "none";
  readonly isEnabled = false;
  readonly isTestData = false;
  async fetchSlots(): Promise<AvailableSlot[]> {
    return [];
  }
}

export type SlotProviderId = "mock" | "none";

/**
 * Wybór źródła terminów przez zmienną SLOT_PROVIDER:
 * - "mock" — terminy przykładowe (domyślnie w trybie deweloperskim)
 * - "none" — sprawdzanie wyłączone (domyślnie na produkcji)
 *
 * Prawdziwe źródło: dodaj klasę implementującą SlotProvider
 * (np. providers/portal.ts) i nowy przypadek poniżej.
 */
export function getSlotProvider(): SlotProvider {
  const configured = process.env.SLOT_PROVIDER as SlotProviderId | undefined;
  const id = configured ?? (process.env.NODE_ENV === "production" ? "none" : "mock");

  switch (id) {
    case "mock":
      return new MockSlotProvider();
    case "none":
    default:
      return new DisabledSlotProvider();
  }
}

/** Informacja dla UI: czy sprawdzanie działa i czy dane są testowe. */
export function getSlotProviderStatus() {
  const provider = getSlotProvider();
  return { id: provider.id, isEnabled: provider.isEnabled, isTestData: provider.isTestData };
}
