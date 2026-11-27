export const instant = false;

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { settleDebt } from "@/app/protected/groups/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { History, Receipt } from "lucide-react";

export default async function HistoryPage() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/auth/login");
  }

  // 1. Get groups user is a member of
  const { data: memberships } = await supabase
    .from("group_members")
    .select("group_id, groups(id, name)")
    .eq("user_id", user.id);

  const groupMap = new Map<string, string>();
  const groupIds: string[] = [];

  (memberships ?? []).forEach((m: any) => {
    if (m.groups) {
      groupMap.set(m.groups.id, m.groups.name);
      groupIds.push(m.groups.id);
    }
  });

  let expenses: any[] = [];
  let memberCounts = new Map<string, number>();

  if (groupIds.length > 0) {
    const { data: expensesData } = await supabase
      .from("expenses")
      .select("*")
      .in("group_id", groupIds)
      .order("created_at", { ascending: false });

    expenses = expensesData ?? [];

    const { data: allMembers } = await supabase
      .from("group_members")
      .select("group_id, user_id")
      .in("group_id", groupIds);

    (allMembers ?? []).forEach((m: any) => {
      memberCounts.set(m.group_id, (memberCounts.get(m.group_id) ?? 0) + 1);
    });
  }

  const formatINR = (cents: number) => {
    const value = (cents / 100).toFixed(2);
    const trimmed = value.includes(".") ? value.replace(/\.?0+$/, "") : value;
    return `₹${Number(trimmed).toLocaleString("en-IN")}`;
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="flex-1 w-full flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <History className="w-6 h-6 text-primary" /> Transaction History
        </h1>
        <p className="text-sm text-muted-foreground">
          Past expenses and payments across all your groups.
        </p>
      </div>

      {expenses.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">
          No transaction history found. Make a payment or record an expense to see it here.
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {expenses.map((expense) => {
            const groupName = groupMap.get(expense.group_id) ?? "Unknown Group";
            const isPending = expense.description?.includes("[Pending]");
            const cleanDesc = expense.description
              ?.replace("[Pending]", "")
              ?.replace("[Settled]", "")
              ?.trim();

            return (
              <Card key={expense.id} className="hover:bg-accent/30 transition-colors">
                <CardContent className="flex items-center justify-between p-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 rounded-full bg-primary/10 p-2 text-primary">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold">{cleanDesc || "Expense"}</span>
                      <span className="text-xs text-muted-foreground">
                        {groupName} · {formatDate(expense.created_at)}
                        {isPending && expense.paid_by === user.id && " (You paid - waiting for settlement)"}
                        {isPending && expense.paid_by !== user.id && ` (You owe share: ${formatINR(Math.round(expense.amount_cents / (memberCounts.get(expense.group_id) || 1)))})`}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="font-bold">{formatINR(expense.amount_cents)}</span>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={isPending ? "outline" : "default"}
                        className={
                          isPending
                            ? "border-amber-500 text-amber-500 bg-amber-500/10 text-[10px]"
                            : "bg-green-500/10 text-green-600 border-transparent text-[10px]"
                        }
                      >
                        {isPending ? "Pending" : "Settled"}
                      </Badge>
                      {isPending && expense.paid_by !== user.id && (
                        <form
                          action={async () => {
                            "use server";
                            await settleDebt(expense.id, user.id, expense.group_id);
                          }}
                        >
                          <button
                            type="submit"
                            className="inline-flex items-center justify-center rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground shadow hover:bg-primary/90"
                          >
                            Settle Up
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
