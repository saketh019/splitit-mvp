import { BottomNav } from "@/components/bottom-nav";
import { ThemeSwitcher } from "@/components/theme-switcher";
import Link from "next/link";
import { User } from "lucide-react";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground items-center">
      {/* Top Bar wrapper */}
      <header className="sticky top-0 z-40 w-full max-w-md mx-auto border-b border-border dark:border-zinc-800 bg-background/80 backdrop-blur-md dark:bg-zinc-950/80">
        <div className="flex h-14 w-full items-center justify-between px-4">
          <Link href="/protected" className="text-lg font-bold tracking-tight">
            SplitIt
          </Link>
          <Link
            href="/protected/profile"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-accent"
            aria-label="Profile"
          >
            <User className="h-6 w-6" />
          </Link>
        </div>
      </header>

      {/* Main Content wrapper */}
      <main className="flex-1 w-full max-w-md mx-auto p-4 pb-24 flex flex-col gap-6">
        {children}
      </main>

      {/* Footer */}
      <footer className="w-full max-w-md mx-auto flex items-center justify-center border-t text-center text-xs gap-8 py-12">
        <p>
          Powered by{" "}
          <a
            href="https://supabase.com/?utm_source=create-next-app&utm_medium=template&utm_term=nextjs"
            target="_blank"
            className="font-bold hover:underline"
            rel="noreferrer"
          >
            Supabase
          </a>
        </p>
        <ThemeSwitcher />
      </footer>

      {/* Bottom Nav wrapper */}
      <BottomNav />
    </div>
  );
}

