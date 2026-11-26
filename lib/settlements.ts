export interface Member {
  user_id: string;
  display_name: string;
}

export interface Expense {
  id: string;
  group_id: string;
  paid_by: string; // user_id
  amount_cents: number;
  description: string;
  created_by: string;
}

export interface Transfer {
  from: string; // user_id or display_name
  to: string;   // user_id or display_name
  amount_cents: number;
}

/**
 * Calculates minimal transfers (who owes whom how much) using integer cents.
 * Algorithm:
 * 1. Compute total expenses paid by each member.
 * 2. Compute fair share for each member (total expenses / number of members).
 * 3. Net balance = paid - fair_share. (Positive means owed money, negative means owes money).
 * 4. Greedily match debtors (negative balance) and creditors (positive balance) to minimize transfers.
 */
export function calculateSettlements(members: Member[], expenses: Expense[]): Transfer[] {
  if (!members || members.length === 0) return [];

  const memberMap = new Map<string, string>(); // user_id -> display_name
  members.forEach((m) => memberMap.set(m.user_id, m.display_name || m.user_id));

  // Initialize net balances in cents
  const balances = new Map<string, number>();
  members.forEach((m) => balances.set(m.user_id, 0));

  let totalExpenses = 0;
  for (const exp of expenses) {
    const amount = Number(exp.amount_cents) || 0;
    totalExpenses += amount;
    const currentPaid = balances.get(exp.paid_by) || 0;
    balances.set(exp.paid_by, currentPaid + amount);
  }

  const numMembers = members.length;
  // If no expenses, no transfers
  if (totalExpenses === 0) return [];

  // Base share per person and remainder for rounding
  const baseShare = Math.floor(totalExpenses / numMembers);
  const remainder = totalExpenses % numMembers;

  // Subtract fair share from each member's balance
  // To handle exact cent distribution when total doesn't divide evenly,
  // we can give 1 extra cent of share to the first 'remainder' members.
  members.forEach((m, index) => {
    const share = baseShare + (index < remainder ? 1 : 0);
    const paid = balances.get(m.user_id) || 0;
    balances.set(m.user_id, paid - share);
  });

  // Separate debtors and creditors
  const debtors: { user_id: string; amount: number }[] = []; // negative balance
  const creditors: { user_id: string; amount: number }[] = []; // positive balance

  balances.forEach((bal, user_id) => {
    if (bal < 0) {
      debtors.push({ user_id, amount: -bal }); // store positive magnitude of debt
    } else if (bal > 0) {
      creditors.push({ user_id, amount: bal });
    }
  });

  const transfers: Transfer[] = [];

  let d = 0;
  let c = 0;

  while (d < debtors.length && c < creditors.length) {
    const debtor = debtors[d];
    const creditor = creditors[c];

    const settleAmount = Math.min(debtor.amount, creditor.amount);

    if (settleAmount > 0) {
      transfers.push({
        from: memberMap.get(debtor.user_id) || debtor.user_id,
        to: memberMap.get(creditor.user_id) || creditor.user_id,
        amount_cents: settleAmount,
      });
    }

    debtor.amount -= settleAmount;
    creditor.amount -= settleAmount;

    if (debtor.amount === 0) d++;
    if (creditor.amount === 0) c++;
  }

  return transfers;
}
