import type { SlotProvider } from "../types";
import { MockSlotProvider } from "./mock";
import { InfoKierowcaNotifyProvider } from "./info-kierowca-notify";

export function getSlotProvider(): SlotProvider {
  const provider = process.env.SLOT_PROVIDER ?? "mock";

  switch (provider) {
    case "info-kierowca":
    case "info-kierowca-notify":
      return new InfoKierowcaNotifyProvider();
    case "mock":
      return new MockSlotProvider();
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

export function getSlotProviderStatus() {
  const provider = getSlotProvider();
  return {
    id: provider.id,
    isEnabled: provider.isEnabled,
    isTestData: provider.isTestData,
  };
}
