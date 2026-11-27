"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type ActionState = { error: string | null; success?: boolean };

export async function createGroup(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Authentication required" };
  }

  const name = formData.get("name")?.toString().trim();
  const displayName = formData.get("display_name")?.toString().trim() || "Member";

  if (!name) {
    return { error: "Group name is required" };
  }

  // Generate a random 6-character uppercase invite code
  const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

  // 1. Insert group
  const { data: groupData, error: groupError } = await supabase
    .from("groups")
    .insert({
      name,
      invite_code: inviteCode,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (groupError || !groupData) {
    return { error: groupError?.message || "Failed to create group" };
  }

  const { error: memberError } = await supabase.from("group_members").insert({
    group_id: groupData.id,
    user_id: user.id,
    display_name: displayName,
  });

  if (memberError) {
    return { error: memberError.message };
  }

  revalidatePath("/protected");
  redirect(`/protected/groups/${groupData.id}`);
}

export async function joinGroup(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Authentication required" };
  }

  const inviteCode = formData.get("invite_code")?.toString().trim().toUpperCase();
  const displayName = formData.get("display_name")?.toString().trim() || "Member";

  if (!inviteCode) {
    return { error: "Invite code is required" };
  }

  // 1. Find group by invite code
  const { data: groupData, error: groupError } = await supabase
    .from("groups")
    .select("id")
    .eq("invite_code", inviteCode)
    .single();

  if (groupError || !groupData) {
    return { error: "Group not found with that invite code" };
  }

  // 2. Check if already a member
  const { data: existingMember } = await supabase
    .from("group_members")
    .select("group_id")
    .eq("group_id", groupData.id)
    .eq("user_id", user.id)
    .single();

  if (!existingMember) {
    // Insert membership
    const { error: memberError } = await supabase.from("group_members").insert({
      group_id: groupData.id,
      user_id: user.id,
      display_name: displayName,
    });

    if (memberError) {
      return { error: memberError.message };
    }
  }

  revalidatePath("/protected");
  redirect(`/protected/groups/${groupData.id}`);
}

export async function addExpense(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Authentication required" };
  }

  const groupId = formData.get("group_id")?.toString().trim();
  const description = formData.get("description")?.toString().trim();
  const amountStr = formData.get("amount")?.toString().trim();
  const paidBy = formData.get("paid_by")?.toString().trim();

  if (!groupId || !description || !amountStr || !paidBy) {
    return { error: "All fields are required" };
  }

  const amountFloat = parseFloat(amountStr);
  if (isNaN(amountFloat) || amountFloat <= 0) {
    return { error: "Invalid amount" };
  }

  const amountCents = Math.round(amountFloat * 100);

  const { error } = await supabase.from("expenses").insert({
    group_id: groupId,
    paid_by: paidBy,
    amount_cents: amountCents,
    description,
    created_by: user.id,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/protected/groups/${groupId}`);
  return { success: true, error: null };
}

export async function addFunds(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return;
  }

  const groupId = formData.get("group_id")?.toString().trim();
  const amountStr = formData.get("amount")?.toString().trim();

  if (!groupId || !amountStr) {
    return;
  }

  const amountFloat = parseFloat(amountStr);
  if (isNaN(amountFloat) || amountFloat <= 0) {
    return;
  }

  const amountCents = Math.round(amountFloat * 100);

  const { data: memberData, error: memberFetchError } = await supabase
    .from("group_members")
    .select("wallet_balance_cents")
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .single();

  if (memberFetchError || !memberData) {
    return;
  }

  const currentBalance = memberData.wallet_balance_cents ?? 0;
  const newBalance = currentBalance + amountCents;

  const { error: updateError } = await supabase
    .from("group_members")
    .update({ wallet_balance_cents: newBalance })
    .eq("group_id", groupId)
    .eq("user_id", user.id);

  if (updateError) {
    console.error(updateError);
    return;
  }

  revalidatePath(`/protected/groups/${groupId}`);
}

export async function deductFunds(
  groupId: string,
  amountCents: number,
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Authentication required" };
  }

  if (!groupId || amountCents <= 0) {
    return { error: "Invalid group or amount" };
  }

  const { data: memberData, error: memberFetchError } = await supabase
    .from("group_members")
    .select("wallet_balance_cents")
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .single();

  if (memberFetchError || !memberData) {
    return { error: "Group membership not found" };
  }

  const currentBalance = memberData.wallet_balance_cents ?? 0;
  if (currentBalance < amountCents) {
    return { error: "Insufficient funds in your wallet" };
  }

  const newBalance = currentBalance - amountCents;

  const { error: updateError } = await supabase
    .from("group_members")
    .update({ wallet_balance_cents: newBalance })
    .eq("group_id", groupId)
    .eq("user_id", user.id);

  if (updateError) {
    return { error: updateError.message };
  }

  revalidatePath(`/protected/groups/${groupId}`);
  return { success: true };
}
export async function createSplitLaterExpense(formData: FormData): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Authentication required" };
  }

  const groupId = formData.get("group_id")?.toString().trim();
  const description = formData.get("description")?.toString().trim() || "Scan & Pay";
  const amountStr = formData.get("amount")?.toString().trim();

  if (!groupId || !amountStr) {
    return { error: "Group ID and amount are required" };
  }

  const totalCents = Math.round(parseFloat(amountStr) * 100);
  if (totalCents <= 0) {
    return { error: "Invalid amount" };
  }

  const { data: memberData, error: memberErr } = await supabase
    .from("group_members")
    .select("wallet_balance_cents, display_name")
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .single();

  if (memberErr || !memberData) {
    return { error: "Membership not found" };
  }

  const currentBalance = memberData.wallet_balance_cents ?? 0;
  if (currentBalance < totalCents) {
    return { error: "Insufficient funds in your personal wallet" };
  }

  const { error: updateErr } = await supabase
    .from("group_members")
    .update({ wallet_balance_cents: currentBalance - totalCents })
    .eq("group_id", groupId)
    .eq("user_id", user.id);

  if (updateErr) {
    return { error: updateErr.message };
  }

  const { error: expErr } = await supabase.from("expenses").insert({
    group_id: groupId,
    paid_by: user.id,
    amount_cents: totalCents,
    description: `${description} [Pending]`,
    created_by: user.id,
    status: "pending",
  });

  if (expErr) {
    return { error: expErr.message };
  }

  revalidatePath(`/protected/groups/${groupId}`);
  revalidatePath("/protected/history");
  return { success: true };
}

export async function settleDebt(expenseId: string, debtorUserId: string, groupId: string): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Authentication required" };
  }

  const { data: expense, error: expErr } = await supabase
    .from("expenses")
    .select("*")
    .eq("id", expenseId)
    .single();

  if (expErr || !expense) {
    return { error: "Expense not found" };
  }

  const { data: members } = await supabase
    .from("group_members")
    .select("user_id, wallet_balance_cents")
    .eq("group_id", groupId);

  const memberList = members ?? [];
  const shareCents = Math.round(expense.amount_cents / memberList.length);

  const debtorMember = memberList.find((m) => m.user_id === debtorUserId);
  const payerMember = memberList.find((m) => m.user_id === expense.paid_by);

  if (!debtorMember || !payerMember) {
    return { error: "Member records not found" };
  }

  const debtorBalance = debtorMember.wallet_balance_cents ?? 0;
  if (debtorBalance < shareCents) {
    return { error: "Insufficient funds in debtor's wallet to settle" };
  }

  await supabase
    .from("group_members")
    .update({ wallet_balance_cents: debtorBalance - shareCents })
    .eq("group_id", groupId)
    .eq("user_id", debtorUserId);

  const payerBalance = payerMember.wallet_balance_cents ?? 0;
  await supabase
    .from("group_members")
    .update({ wallet_balance_cents: payerBalance + shareCents })
    .eq("group_id", groupId)
    .eq("user_id", expense.paid_by);

  const cleanDesc = expense.description?.replace("[Pending]", "[Settled]") ?? "Expense [Settled]";
  await supabase
    .from("expenses")
    .update({ status: "settled", description: cleanDesc })
    .eq("id", expenseId);

  revalidatePath(`/protected/groups/${groupId}`);
  revalidatePath("/protected/history");
  return { success: true };
}

export async function deleteExpense(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return;
  }

  const groupId = formData.get("group_id")?.toString().trim();
  const expenseId = formData.get("expense_id")?.toString().trim();

  const { error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", expenseId)
    .eq("group_id", groupId);

  if (error) {
    console.error(error);
    return;
  }

  revalidatePath(`/protected/groups/${groupId}`);
}