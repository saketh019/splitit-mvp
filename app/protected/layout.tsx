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
    <main className="min-h-screen flex flex-col items-center bg-background">
      <div className="flex-1 w-full flex flex-col items-center">
        <header className="sticky top-0 z-40 w-full max-w-md border-b border-border dark:border-zinc-800 bg-background/80 backdrop-blur-md dark:bg-zinc-950/80">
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

        <div className="flex-1 w-full flex flex-col bg-background">
          <div className="flex-1 w-full max-w-md flex flex-col gap-6 p-4 pb-24">
            {children}
          </div>
        </div>

        <BottomNav />
      </div>
      <footer className="w-full flex items-center justify-center border-t mx-auto text-center text-xs gap-8 py-16">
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
    </main>
  );
}
