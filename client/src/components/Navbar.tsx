import { Link, useLocation } from "wouter";
import { Show, UserButton } from "@clerk/react";
import { Bug, LayoutDashboard } from "lucide-react";

export function Navbar() {
  const [location] = useLocation();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/[0.06]">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="w-7 h-7 rounded-lg gradient-btn flex items-center justify-center">
            <Bug className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-sm tracking-tight">BugHunter AI</span>
        </Link>

        <div className="flex items-center gap-3">
          <Show when="signed-in">
            <Link href="/dashboard">
              <button
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  location === "/dashboard"
                    ? "bg-white/[0.08] text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
                }`}
                data-testid="nav-dashboard"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Dashboard
              </button>
            </Link>
            <UserButton afterSignOutUrl="/" />
          </Show>
          <Show when="signed-out">
            <Link href="/sign-in">
              <button
                className="px-3 py-1.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-white/[0.04] transition-colors"
                data-testid="nav-signin"
              >
                Sign in
              </button>
            </Link>
            <Link href="/sign-up">
              <button className="gradient-btn px-3 py-1.5 rounded-md text-sm" data-testid="nav-signup">
                Get started
              </button>
            </Link>
          </Show>
        </div>
      </div>
    </nav>
  );
}
