"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, Landmark, LogOut, Wallet } from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();
  const [email, setEmail] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const supabase = createClient();
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setEmail(user.email ?? "");
      }
      setLoading(false);
    };
    fetchUser();
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
  };

  return (
    <div className="flex-1 w-full max-w-md mx-auto flex flex-col gap-6 p-4">
      <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>

      <Card>
        <CardContent className="flex flex-col gap-2 p-4">
          <div className="text-sm text-muted-foreground">Email</div>
          <p className="font-medium">{loading ? "Loading..." : email}</p>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Wallet className="h-4 w-4" /> Wallet Balance
          </div>
          <p className="text-3xl font-bold">₹0.00</p>
        </CardContent>
      </Card>

      <div className="flex items-center gap-2">
        <Badge className="bg-green-100 text-green-700 border-transparent">KYC Verified</Badge>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-2 p-0">
          <Link
            href="/protected/profile/bank-accounts"
            className="flex items-center gap-3 rounded-none px-4 py-3 text-sm font-medium hover:bg-accent"
          >
            <Landmark className="h-5 w-5" /> Bank Accounts
          </Link>
          <Link
            href="/protected/profile/notifications"
            className="flex items-center gap-3 rounded-none px-4 py-3 text-sm font-medium hover:bg-accent"
          >
            <Bell className="h-5 w-5" /> Notifications
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 rounded-none px-4 py-3 text-sm font-medium text-red-500 hover:bg-accent"
          >
            <LogOut className="h-5 w-5" /> Logout
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
