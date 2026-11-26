"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface Person {
  id: string;
  name: string;
  amount: string;
}

interface SettlementRow {
  name: string;
  itemCents: number;
  shareCents: number;
  finalCents: number;
}

export function SplitCalculator() {
  const [totalBill, setTotalBill] = useState("");
  const [people, setPeople] = useState<Person[]>([
    { id: "1", name: "Person 1", amount: "" },
    { id: "2", name: "Person 2", amount: "" },
    { id: "3", name: "Person 3", amount: "" },
  ]);
  const [results, setResults] = useState<{
    totalCents: number;
    sharedCents: number;
    rows: SettlementRow[];
  } | null>(null);

  const addPerson = () => {
    setPeople([
      ...people,
      { id: crypto.randomUUID(), name: `Person ${people.length + 1}`, amount: "" },
    ]);
  };

  const calculate = () => {
    const totalCents = Math.round((parseFloat(totalBill) || 0) * 100);
    const itemsCents = people.reduce(
      (sum, person) => sum + Math.round((parseFloat(person.amount) || 0) * 100),
      0,
    );
    const sharedCents = Math.max(0, totalCents - itemsCents);
    const count = people.length;
    const perPersonCents = count > 0 ? Math.floor(sharedCents / count) : 0;
    const remainderCents = count > 0 ? sharedCents - perPersonCents * count : 0;

    const rows = people.map((person, index) => {
      const itemCents = Math.round((parseFloat(person.amount) || 0) * 100);
      const shareCents = index === count - 1 ? perPersonCents + remainderCents : perPersonCents;
      const finalCents = itemCents + shareCents;
      return {
        name: person.name?.trim() || `Person ${index + 1}`,
        itemCents,
        shareCents,
        finalCents,
      };
    });

    setResults({ totalCents, sharedCents, rows });
  };

  const formatINR = (cents: number) => {
    const value = (cents / 100).toFixed(2);
    const trimmed = value.includes(".") ? value.replace(/\.?0+$/, "") : value;
    return `₹${trimmed}`;
  };

  return (
    <div className="flex-1 w-full flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Total Bill Amount</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g., 1520"
            value={totalBill}
            onChange={(e) => setTotalBill(e.target.value)}
            className="text-2xl font-semibold"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>People</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {people.map((person, index) => (
            <div key={person.id} className="flex items-center gap-2">
              <Input
                placeholder={`Person ${index + 1}`}
                value={person.name}
                onChange={(e) => {
                  const next = [...people];
                  next[index] = { ...person, name: e.target.value };
                  setPeople(next);
                }}
              />
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="0"
                value={person.amount}
                onChange={(e) => {
                  const next = [...people];
                  next[index] = { ...person, amount: e.target.value };
                  setPeople(next);
                }}
              />
            </div>
          ))}
          <Button type="button" variant="outline" onClick={addPerson}>
            Add Person
          </Button>
        </CardContent>
      </Card>

      <Button type="button" className="w-full" onClick={calculate}>
        Calculate
      </Button>

      {results && (
        <Card>
          <CardHeader>
            <CardTitle>Split Summary</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <p>Total Bill: {formatINR(results.totalCents)}</p>
            <p>Shared Amount: {formatINR(results.sharedCents)}</p>
            <ul className="mt-2 flex flex-col gap-1">
              {results.rows.map((row) => (
                <li key={row.name} className="flex justify-between">
                  <span>{row.name}</span>
                  <span>{formatINR(row.finalCents)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
