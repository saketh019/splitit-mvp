import { SplitCalculator } from "@/components/split-calculator";

export default function CalculatorPage() {
  return (
    <div className="flex-1 w-full max-w-md mx-auto flex flex-col gap-6 p-4">
      <h1 className="text-2xl font-bold tracking-tight">Split Calculator</h1>
      <SplitCalculator />
    </div>
  );
}
