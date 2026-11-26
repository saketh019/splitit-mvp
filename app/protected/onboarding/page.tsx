"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function OnboardingPage() {
  const router = useRouter();

  return (
    <div className="flex-1 w-full max-w-md mx-auto flex flex-col gap-6 p-4">
      <h1 className="text-2xl font-bold tracking-tight">Verify your identity to unlock your shared wallet</h1>
      <Card>
        <CardContent className="flex flex-col gap-4 p-6">
          <p className="text-sm text-muted-foreground">Upload a government-issued ID to complete your KYC verification.</p>
          <Button variant="outline" className="w-full" type="button">
            Upload PAN
          </Button>
          <Button variant="outline" className="w-full" type="button">
            Upload Aadhaar
          </Button>
          <Button className="w-full" size="lg" type="button" onClick={() => router.push("/protected")}>
            Complete KYC (Simulated)
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
