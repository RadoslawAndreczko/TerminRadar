import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { MonitorForm } from "@/components/monitors/monitor-form";
import { defaultMonitorValues } from "@/lib/monitors/mapper";

export const metadata: Metadata = { title: "Nowa obserwacja" };

export default function NewMonitorPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href="/monitors"
        className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm font-medium"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Obserwacje
      </Link>
      <PageHeader
        title="Nowa obserwacja"
        description="Powiadomimy cię, gdy pojawi się wolny termin spełniający te warunki."
      />
      <MonitorForm mode="create" defaultValues={defaultMonitorValues()} />
    </div>
  );
}
