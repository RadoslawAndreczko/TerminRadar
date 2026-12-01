import { FlaskConical, PlugZap } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getSlotProviderStatus } from "@/lib/slots/providers";

/**
 * Informacja o źródle terminów:
 * - tryb testowy (mock) — terminy są przykładowe,
 * - źródło wyłączone — automatyczne sprawdzanie nie działa.
 */
export function ProviderNotice() {
  const status = getSlotProviderStatus();

  if (status.isTestData) {
    return (
      <Alert className="mb-6 border-warning/50 bg-warning/10">
        <FlaskConical />
        <AlertTitle>Tryb testowy</AlertTitle>
        <AlertDescription>
          Terminy są generowane przykładowo, żeby można było sprawdzić powiadomienia. Nie da się ich zarezerwować.
        </AlertDescription>
      </Alert>
    );
  }

  if (!status.isEnabled) {
    return (
      <Alert className="mb-6">
        <PlugZap />
        <AlertTitle>Sprawdzanie terminów jest wyłączone</AlertTitle>
        <AlertDescription>
          Obserwacje są zapisane, ale nie są jeszcze sprawdzane. Powiadomimy cię, gdy tylko włączymy sprawdzanie.
        </AlertDescription>
      </Alert>
    );
  }

  return null;
}
