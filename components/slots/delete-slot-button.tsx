"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteFoundSlot } from "@/app/(dashboard)/slots/actions";
import { Button } from "@/components/ui/button";

export function DeleteSlotButton({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Usuń z historii: ${label}`}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await deleteFoundSlot(id);
          if (result.ok) {
            toast.success(result.message);
            router.refresh();
          } else {
            toast.error(result.error);
          }
        })
      }
    >
      {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
    </Button>
  );
}
