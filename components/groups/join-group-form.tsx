"use client";

import { useActionState } from "react";
import { joinGroup } from "@/app/protected/groups/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function JoinGroupForm() {
  const [state, formAction, isPending] = useActionState(joinGroup, { error: null });

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <Label htmlFor="invite_code">Invite Code</Label>
        <Input
          id="invite_code"
          name="invite_code"
          placeholder="e.g. AB12CD"
          required
          className="mt-1 uppercase font-mono"
        />
      </div>
      <div>
        <Label htmlFor="display_name">Your Display Name</Label>
        <Input
          id="display_name"
          name="display_name"
          placeholder="e.g. Bob"
          required
          className="mt-1"
        />
      </div>
      {state.error && (
        <p className="text-sm text-red-500 font-medium">{state.error}</p>
      )}
      <Button type="submit" disabled={isPending} variant="outline" className="w-full">
        {isPending ? "Joining..." : "Join Group"}
      </Button>
    </form>
  );
}
