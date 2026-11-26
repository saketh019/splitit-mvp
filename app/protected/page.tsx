export const instant = false;

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CreateGroupForm } from "@/components/groups/create-group-form";
import { JoinGroupForm } from "@/components/groups/join-group-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Users } from "lucide-react";

export default async function ProtectedPage() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/auth/login");
  }

  // Fetch groups where the current user is a member
  const { data: memberships, error: memberError } = await supabase
    .from("group_members")
    .select("group_id")
    .eq("user_id", user.id);

  let groups: {
    id: string;
    name: string;
    invite_code: string;
  }[] = [];
  if (!memberError && memberships && memberships.length > 0) {
    const groupIds = memberships.map((m) => m.group_id);
    const { data: groupsData } = await supabase
      .from("groups")
      .select("*")
      .in("id", groupIds)
      .order("created_at", { ascending: false });

    if (groupsData) {
      groups = groupsData;
    }
  }

  return (
    <div className="flex-1 w-full max-w-4xl mx-auto flex flex-col gap-8 p-4">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Your Groups</h1>
        <p className="text-muted-foreground">
          Create or join a group to start tracking shared trip and flatmate expenses.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Create a Group</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateGroupForm />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Join a Group</CardTitle>
          </CardHeader>
          <CardContent>
            <JoinGroupForm />
          </CardContent>
        </Card>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Users className="w-5 h-5" /> Active Groups ({groups.length})
        </h2>
        {groups.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">
            You have not joined any groups yet. Create or join one above!
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {groups.map((group) => (
              <Link key={group.id} href={`/protected/groups/${group.id}`}>
                <Card className="hover:bg-accent/50 transition cursor-pointer h-full">
                  <CardHeader>
                    <CardTitle className="text-lg">{group.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground font-mono">
                      Invite Code: {group.invite_code}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

