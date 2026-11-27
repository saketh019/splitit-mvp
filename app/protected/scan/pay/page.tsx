"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { deductFunds, createSplitLaterExpense } from "@/app/protected/groups/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface Member {
  id: string;
  name: string;
  itemAmount: string;
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!value)} className="flex w-full items-center justify-between rounded-xl border p-4">
      <span className="text-sm font-medium">{label}</span>
      <span className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${value ? "bg-blue-500" : "bg-muted"}`}>
        <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${value ? "translate-x-6" : "translate-x-1"}`} />
      </span>
    </button>
  );
}

export default function ScanPayPage() {
  const router = useRouter();
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [members, setMembers] = useState<Member[]>([]);
  const [totalAmount, setTotalAmount] = useState<string>("");
  const [description, setDescription] = useState<string>("Scan & Pay");
  const [splitLater, setSplitLater] = useState<boolean>(false);
  const [evenSplit, setEvenSplit] = useState<boolean>(true);
  const [balanceInfo, setBalanceInfo] = useState<string | null>(null);

  useEffect(() => {
    const fetchGroups = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: memberships } = await supabase
        .from("group_members")
        .select("group_id")
        .eq("user_id", user.id);
      const groupIds = (memberships ?? []).map((m) => m.group_id);
      const groupsResult = groupIds.length > 0
        ? await supabase.from("groups").select("id, name").in("id", groupIds)
        : null;
      const fetchedGroups = (groupsResult?.data ?? []).map((g) => ({ id: g.id, name: g.name }));
      setGroups(fetchedGroups);
      if (fetchedGroups.length > 0) {
        setSelectedGroupId(fetchedGroups[0].id);
      }
    };
    fetchGroups();
  }, []);

  useEffect(() => {
    const fetchMembers = async () => {
      if (!selectedGroupId) return;
      const supabase = createClient();
      const { data: membersData } = await supabase
        .from("group_members")
        .select("user_id, display_name")
        .eq("group_id", selectedGroupId);
      setMembers(
        (membersData ?? []).map((m) => ({
          id: m.user_id ?? m.display_name,
          name: m.display_name ?? m.user_id,
          itemAmount: "",
        })),
      );
    };
    fetchMembers();
  }, [selectedGroupId]);

  const handleGroupChange = async (id: string) => {
    setSelectedGroupId(id);
    const supabase = createClient();
    const { data: membersData } = await supabase
      .from("group_members")
      .select("user_id, display_name")
      .eq("group_id", id);
    setMembers(
      (membersData ?? []).map((m) => ({
        id: m.user_id ?? m.display_name,
        name: m.display_name ?? m.user_id,
        itemAmount: "",
      })),
    );
    setBalanceInfo(null);
  };

  const handleCheckBalance = async () => {
    if (!selectedGroupId) return;
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: membersData } = await supabase
      .from("group_members")
      .select("user_id, wallet_balance_cents")
      .eq("group_id", selectedGroupId);

    const list = membersData ?? [];
    const totalGroupCents = list.reduce((sum, m) => sum + (m.wallet_balance_cents ?? 0), 0);
    const userRecord = list.find((m) => m.user_id === user.id);
    const userCents = userRecord?.wallet_balance_cents ?? 0;

    setBalanceInfo(`Group Balance: ${formatINR(totalGroupCents)} | Your Balance: ${formatINR(userCents)}`);
  };

  const totalCents = Math.round((parseFloat(totalAmount) || 0) * 100);
  const sumItemsCents = members.reduce(
    (sum, m) => sum + Math.round((parseFloat(m.itemAmount) || 0) * 100),
    0,
  );
  const sharedCents = Math.max(0, totalCents - sumItemsCents);
  const perPersonCents = members.length > 0 ? Math.floor(sharedCents / members.length) : 0;
  const remainderCents = members.length > 0 ? sharedCents - perPersonCents * members.length : 0;

  const evenShareCents = members.length > 0 ? Math.floor(totalCents / members.length) : 0;
  const evenRemainderCents = members.length > 0 ? totalCents - evenShareCents * members.length : 0;

  const formatINR = (cents: number) => {
    const value = (cents / 100).toFixed(2);
    const trimmed = value.includes(".") ? value.replace(/\.?0+$/, "") : value;
    return `₹${trimmed}`;
  };

  const handleAction = async () => {
    if (totalCents <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert("Authentication required");
      return;
    }

    if (splitLater) {
      const formData = new FormData();
      formData.append("group_id", selectedGroupId);
      formData.append("description", description);
      formData.append("amount", totalAmount);

      const res = await createSplitLaterExpense(formData);
      if (res.error) {
        alert(res.error);
        return;
      }
      alert(`Payment processed from your wallet! Recorded as Pending (${formatINR(totalCents)}).`);
      router.push("/protected");
    } else {
      const res = await deductFunds(selectedGroupId, totalCents);
      if (res.error) {
        alert(res.error);
        return;
      }

      const { error: expenseError } = await supabase.from("expenses").insert({
        group_id: selectedGroupId,
        paid_by: user.id,
        amount_cents: totalCents,
        description: `${description.trim() || "Scan & Pay"} [Settled]`,
        created_by: user.id,
        status: "settled",
      });

      if (expenseError) {
        alert(expenseError.message);
        return;
      }

      alert(`Payment successful! Settled immediately (${formatINR(totalCents)}).`);
      router.push("/protected");
    }
  };

  const actionLabel = "Confirm Payment";

  return (
    <div className="flex-1 w-full flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Group</span>
            <Button variant="outline" size="sm" type="button" onClick={handleCheckBalance}>
              Check Balance
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <select
            value={selectedGroupId}
            onChange={(e) => handleGroupChange(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
          {balanceInfo && (
            <p className="text-xs font-medium text-primary bg-primary/10 p-2 rounded-md">
              {balanceInfo}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Description</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            type="text"
            placeholder="e.g., Dinner, Groceries"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Total Amount</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g., 1520"
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Settlement</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-4">
          <Toggle label="Split Later" value={splitLater} onChange={setSplitLater} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Split Method</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-4">
          <Toggle label="Even Split" value={evenSplit} onChange={setEvenSplit} />
        </CardContent>
      </Card>

      {evenSplit ? (
        <Card>
          <CardHeader>
            <CardTitle>Even Split Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-1">
              {members.map((m, i) => {
                const shareCents = i === members.length - 1 ? evenShareCents + evenRemainderCents : evenShareCents;
                return (
                  <li key={m.id} className="flex justify-between text-sm">
                    <span>{m.name}</span>
                    <span>{formatINR(shareCents)}</span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Uneven Split</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {members.map((m, i) => {
              const itemCents = Math.round((parseFloat(m.itemAmount) || 0) * 100);
              const shareCents = i === members.length - 1 ? perPersonCents + remainderCents : perPersonCents;
              const finalCents = itemCents + shareCents;
              return (
                <div key={m.id} className="flex items-center justify-between gap-2 rounded-md border p-3">
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{m.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatINR(itemCents)} + {formatINR(shareCents)} = {formatINR(finalCents)}
                    </span>
                  </div>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-24"
                    placeholder="0"
                    value={m.itemAmount}
                    onChange={(e) => {
                      const next = [...members];
                      next[i] = { ...m, itemAmount: e.target.value };
                      setMembers(next);
                    }}
                  />
                </div>
              );
            })}
            <p className="text-sm text-muted-foreground">Shared Amount: {formatINR(sharedCents)}</p>
          </CardContent>
        </Card>
      )}

      <Button className="w-full" size="lg" onClick={handleAction}>
        {actionLabel}
      </Button>
    </div>
  );
}