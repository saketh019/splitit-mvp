"use client";

import { useActionState } from "react";
import { createGroup } from "@/app/protected/groups/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CreateGroupForm() {
  const [state, formAction, isPending] = useActionState(createGroup, { error: null });

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <Label htmlFor="name">Group Name</Label>
        <Input
          id="name"
          name="name"
          placeholder="e.g. Summer Trip to Bali"
          required
          className="mt-1"
        />
      </div>
      <div>
        <Label htmlFor="display_name">Your Display Name</Label>
        <Input
          id="display_name"
          name="display_name"
          placeholder="e.g. Alice"
          required
          className="mt-1"
        />
      </div>
      {state.error && (
        <p className="text-sm text-red-500 font-medium">{state.error}</p>
      )}
      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? "Creating..." : "Create Group"}
      </Button>
    </form>
  );
}
