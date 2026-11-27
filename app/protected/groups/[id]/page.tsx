export const instant = false;

import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { calculateSettlements } from "@/lib/settlements";
import { AddExpenseForm } from "@/components/groups/add-expense-form";
import { deleteExpense, addFunds, settleDebt } from "@/app/protected/groups/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, ArrowLeft, Receipt, Wallet } from "lucide-react";

export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/auth/login");
  }

  const { data: group, error: groupError } = await supabase
    .from("groups")
    .select("*")
    .eq("id", id)
    .single();

  if (groupError || !group) {
    notFound();
  }

  const { data: members } = await supabase
    .from("group_members")
    .select("user_id, display_name, wallet_balance_cents")
    .eq("group_id", id);

  const { data: expenses } = await supabase
    .from("expenses")
    .select("*")
    .eq("group_id", id)
    .order("created_at", { ascending: false });

  const memberList = (members ?? []) as {
    user_id: string;
    display_name: string;
    wallet_balance_cents?: number;
  }[];
  const expenseList = (expenses ?? []) as {
    id: string;
    group_id: string;
    paid_by: string;
    amount_cents: number;
    description: string;
    created_by: string;
    status?: string;
  }[];

  const transfers = calculateSettlements(memberList, expenseList);

  const formatAmount = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  const formatINR = (cents: number) => {
    const value = (cents / 100).toFixed(2);
    const trimmed = value.includes(".") ? value.replace(/\.?0+$/, "") : value;
    return `₹${Number(trimmed).toLocaleString("en-IN")}`;
  };

  const totalGroupWalletCents = memberList.reduce(
    (sum, m) => sum + (m.wallet_balance_cents ?? 0),
    0,
  );
  const currentUserMember = memberList.find((m) => m.user_id === user.id);
  const currentUserWalletCents = currentUserMember?.wallet_balance_cents ?? 0;

  const getDisplayName = (userId: string) =>
    memberList.find((member) => member.user_id === userId)?.display_name ??
    userId;

  return (
    <div className="flex-1 w-full max-w-4xl mx-auto flex flex-col gap-8 p-4">
      <Link
        href="/protected"
        className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-2 w-fit"
      >
        <ArrowLeft className="w-4 h-4" /> Back to groups
      </Link>

      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">{group.name}</h1>
        <p className="text-muted-foreground">
          Invite Code:{" "}
          <span className="font-mono font-semibold text-foreground">
            {group.invite_code}
          </span>
        </p>
      </div>

      <Card className="border-primary/50 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-primary" /> Group Wallet
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex justify-between items-baseline">
            <span className="text-sm text-muted-foreground">Total Group Balance</span>
            <span className="text-2xl font-bold">{formatINR(totalGroupWalletCents)}</span>
          </div>
          <div className="flex justify-between items-baseline border-t border-border pt-3">
            <span className="text-sm text-muted-foreground">Your Balance</span>
            <span className="text-lg font-semibold">{formatINR(currentUserWalletCents)}</span>
          </div>
          <form action={addFunds} className="flex gap-2 pt-2 border-t border-border">
            <input type="hidden" name="group_id" value={id} />
            <input
              type="number"
              name="amount"
              min="1"
              step="0.01"
              placeholder="Amount in ₹"
              required
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 shrink-0"
            >
              Add Funds
            </button>
          </form>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6 items-start">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-4 h-4" /> Members
            </CardTitle>
          </CardHeader>
          <CardContent>
            {memberList.length === 0 ? (
              <p className="text-sm text-muted-foreground">No members found.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {memberList.map((member) => (
                  <li
                    key={member.user_id}
                    className="flex items-center justify-between rounded-md border p-3"
                  >
                    <span className="font-medium">
                      {member.display_name || member.user_id}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="w-4 h-4" /> Add Expense
            </CardTitle>
          </CardHeader>
          <CardContent>
            {memberList.length > 0 ? (
              <AddExpenseForm groupId={id} members={memberList} />
            ) : (
              <p className="text-sm text-muted-foreground">
                Add a member before adding expenses.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Expenses</CardTitle>
        </CardHeader>
        <CardContent>
          {expenseList.length === 0 ? (
            <p className="text-muted-foreground">No expenses recorded yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {expenseList.map((expense) => (
                <li
                  key={expense.id}
                  className="flex items-center justify-between rounded-md border p-3"
                >
                  <div>
                    <p className="font-medium">{expense.description}</p>
                    <p className="text-sm text-muted-foreground">
                      Paid by {getDisplayName(expense.paid_by)} ·{" "}
                      {formatAmount(expense.amount_cents)}
                    </p>
                  </div>
                  <form action={deleteExpense}>
                    <input type="hidden" name="group_id" value={group.id} />
                    <input type="hidden" name="expense_id" value={expense.id} />
                    <button
                      type="submit"
                      className="h-9 rounded-md bg-destructive px-3 py-2 text-sm font-medium text-destructive-foreground shadow-sm hover:bg-destructive/90"
                    >
                      Delete
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Who owes whom (Pending & Settlements)</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {/* Pending Split Later Expenses */}
          {expenseList.filter((e) => e.status === "pending" || e.description?.includes("[Pending]")).length > 0 && (
            <div className="flex flex-col gap-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pending Split Later</h4>
              <ul className="flex flex-col gap-2">
                {expenseList
                  .filter((e) => e.status === "pending" || e.description?.includes("[Pending]"))
                  .map((expense) => {
                    const payerName = getDisplayName(expense.paid_by);
                    const shareCents = Math.round(expense.amount_cents / memberList.length);
                    return memberList
                      .filter((m) => m.user_id !== expense.paid_by)
                      .map((debtor) => (
                        <li
                          key={`${expense.id}-${debtor.user_id}`}
                          className="flex items-center justify-between rounded-md border p-3 bg-amber-500/5 border-amber-500/20"
                        >
                          <div className="flex flex-col">
                            <span className="text-sm font-medium">
                              {debtor.display_name} owes {payerName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              For: {expense.description?.replace("[Pending]", "").trim()} ({formatINR(shareCents)})
                            </span>
                          </div>
                          <form
                            action={async () => {
                              "use server";
                              await settleDebt(expense.id, debtor.user_id, id);
                            }}
                          >
                            <button
                              type="submit"
                              className="inline-flex items-center justify-center rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow hover:bg-primary/90"
                            >
                              Settle Up
                            </button>
                          </form>
                        </li>
                      ));
                  })}
              </ul>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Overall Balances</h4>
            {transfers.length === 0 ? (
              <p className="text-muted-foreground text-sm">All settled up - no transfers needed.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {transfers.map((transfer, index) => (
                  <li
                    key={index}
                    className="flex items-center justify-between rounded-md border p-3"
                  >
                    <p className="text-sm">
                      <span className="font-medium">{transfer.from}</span> owes{" "}
                      <span className="font-medium">{transfer.to}</span>
                    </p>
                    <p className="font-semibold text-sm">{formatAmount(transfer.amount_cents)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}