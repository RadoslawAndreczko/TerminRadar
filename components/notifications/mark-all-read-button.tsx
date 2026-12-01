"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { markAllNotificationsRead } from "@/app/(dashboard)/notifications/actions";
import { Button } from "@/components/ui/button";

export function MarkAllReadButton() {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await markAllNotificationsRead();
          if (result.ok) {
            toast.success("Wszystkie oznaczone jako przeczytane");
            router.refresh();
          } else {
            toast.error(result.error);
          }
        })
      }
    >
      {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : <CheckCheck aria-hidden />}
      Oznacz wszystkie jako przeczytane
    </Button>
  );
}
