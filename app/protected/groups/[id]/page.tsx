export const instant = false;

import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { calculateSettlements } from "@/lib/settlements";
import { AddExpenseForm } from "@/components/groups/add-expense-form";
import { deleteExpense } from "@/app/protected/groups/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, ArrowLeft, Receipt } from "lucide-react";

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
    .select("*")
    .eq("group_id", id);

  const { data: expenses } = await supabase
    .from("expenses")
    .select("*")
    .eq("group_id", id)
    .order("created_at", { ascending: false });

  const memberList = (members ?? []) as {
    user_id: string;
    display_name: string;
  }[];
  const expenseList = (expenses ?? []) as {
    id: string;
    group_id: string;
    paid_by: string;
    amount_cents: number;
    description: string;
    created_by: string;
  }[];

  const transfers = calculateSettlements(memberList, expenseList);

  const formatAmount = (cents: number) => `$${(cents / 100).toFixed(2)}`;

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
          <CardTitle>Who owes whom</CardTitle>
        </CardHeader>
        <CardContent>
          {transfers.length === 0 ? (
            <p className="text-muted-foreground">All settled up - no transfers needed.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {transfers.map((transfer, index) => (
                <li
                  key={index}
                  className="flex items-center justify-between rounded-md border p-3"
                >
                  <p>
                    <span className="font-medium">{transfer.from}</span> owes{" "}
                    <span className="font-medium">{transfer.to}</span>
                  </p>
                  <p className="font-semibold">{formatAmount(transfer.amount_cents)}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}