"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { QrCode } from "lucide-react";

export default function ScanPage() {
  const router = useRouter();

  return (
    <div className="flex-1 w-full max-w-md mx-auto flex flex-col gap-6 p-4">
      <h1 className="text-2xl font-bold tracking-tight">Scan to Pay</h1>
      <Card>
        <CardContent className="flex flex-col items-center gap-4 p-8">
          <QrCode className="h-16 w-16 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Scan a QR code to pay a share of the bill</p>
          <Button size="lg" className="w-full" onClick={() => router.push("/protected/scan/pay")}>
            Simulate QR Scan
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
