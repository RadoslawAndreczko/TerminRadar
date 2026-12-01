import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";

import { PageHeader } from "@/components/layout/page-header";
import { MonitorForm } from "@/components/monitors/monitor-form";
import { monitorRowToValues } from "@/lib/monitors/mapper";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edycja obserwacji" };

export default async function EditMonitorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const { data: monitor } = await supabase.from("monitors").select("*").eq("id", id).maybeSingle();
  if (!monitor) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href="/monitors"
        className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm font-medium"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Obserwacje
      </Link>
      <PageHeader title="Edycja obserwacji" description={monitor.name} />
      <MonitorForm mode="edit" monitorId={monitor.id} defaultValues={monitorRowToValues(monitor)} />
    </div>
  );
}
