import type { SlotProvider } from "../types";
import { MockProvider } from "./mock";
import { InfoKierowcaNotifyProvider } from "./info-kierowca-notify";

export function getSlotProvider(): SlotProvider {
  const provider = process.env.SLOT_PROVIDER ?? "mock";

  switch (provider) {
    case "info-kierowca":
    case "info-kierowca-notify":
      return new InfoKierowcaNotifyProvider();
    case "mock":
      return new MockProvider();
    case "none":
    default:
      return {
        id: "none",
        isEnabled: false,
        isTestData: false,
        async fetchSlots() {
          return [];
        },
      };
  }
}

/** Status źródła terminów — używane w UI */
export function getSlotProviderStatus() {
  const provider = getSlotProvider();
  return {
    id: provider.id,
    isEnabled: provider.isEnabled,
    isTestData: provider.isTestData,
  };
}
