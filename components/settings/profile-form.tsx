"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { updateProfile } from "@/app/(dashboard)/settings/actions";
import { SubmitButton } from "@/components/auth/submit-button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { applyFieldErrors } from "@/lib/forms";
import { profileSchema, type ProfileInput } from "@/lib/validations/settings";

export function ProfileForm({ fullName, email }: { fullName: string; email: string }) {
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName },
  });

  async function onSubmit(values: ProfileInput) {
    const result = await updateProfile(values);
    if (result.ok) {
      toast.success(result.message);
      form.reset(values);
    } else if (!applyFieldErrors(form, result.fieldErrors)) {
      toast.error(result.error);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid max-w-md gap-5" noValidate>
        <FormField
          control={form.control}
          name="fullName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Imię</FormLabel>
              <FormControl>
                <Input autoComplete="name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-2">
          <Label htmlFor="account-email">E-mail</Label>
          <Input id="account-email" value={email} readOnly disabled />
          <p className="text-muted-foreground text-sm">Na ten adres wysyłamy powiadomienia.</p>
        </div>
        <SubmitButton
          pending={form.formState.isSubmitting}
          pendingLabel="Zapisywanie…"
          className="w-fit"
        >
          Zapisz profil
        </SubmitButton>
      </form>
    </Form>
  );
}
