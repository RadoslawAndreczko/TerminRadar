"use client";

import * as React from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteAccount } from "@/app/(dashboard)/settings/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DELETE_CONFIRMATION_WORD } from "@/lib/validations/settings";

export function DeleteAccount() {
  const [open, setOpen] = React.useState(false);
  const [confirmation, setConfirmation] = React.useState("");
  const [pending, startTransition] = React.useTransition();
  const confirmed = confirmation.trim().toUpperCase() === DELETE_CONFIRMATION_WORD;

  function remove() {
    startTransition(async () => {
      const result = await deleteAccount(confirmation);
      // Po sukcesie akcja przekierowuje na /login — tu wracamy tylko z błędem.
      if (result && !result.ok) toast.error(result.error);
    });
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setConfirmation("");
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="text-destructive hover:text-destructive border-destructive/40">
          <Trash2 aria-hidden />
          Usuń konto
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Usunąć konto na zawsze?</AlertDialogTitle>
          <AlertDialogDescription>
            Usuniemy profil, wszystkie obserwacje, znalezione terminy i powiadomienia. Tej operacji nie można cofnąć.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="delete-confirmation">
            Wpisz <strong>{DELETE_CONFIRMATION_WORD}</strong>, żeby potwierdzić
          </Label>
          <Input
            id="delete-confirmation"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            autoComplete="off"
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Anuluj</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: "destructive" })}
            disabled={!confirmed || pending}
            onClick={(event) => {
              event.preventDefault();
              remove();
            }}
          >
            {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
            Usuń konto
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
