import { Link } from "@tanstack/react-router";
import { Home, Map, Search, Calendar, User } from "lucide-react";

const items = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/map", label: "Map", icon: Map },
  { to: "/search", label: "Search", icon: Search },
  { to: "/events", label: "Events", icon: Calendar },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export function BottomNav() {
  return (
    <nav
      className="glass fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full px-2 py-2"
      aria-label="Primary"
    >
      {items.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: true }}
          activeProps={{
            className:
              "group relative flex h-11 min-w-11 items-center gap-2 rounded-full px-3 text-xs font-medium transition-all brand-gradient text-brand-foreground shadow-lg",
          }}
          inactiveProps={{
            className:
              "group relative flex h-11 min-w-11 items-center gap-2 rounded-full px-3 text-xs font-medium transition-all text-muted-foreground hover:text-foreground",
          }}
          aria-label={label}
        >
          {({ isActive }: { isActive: boolean }) => (
            <>
              <Icon className="h-4.5 w-4.5" strokeWidth={2.2} />
              <span className={isActive ? "inline" : "hidden sm:inline"}>{label}</span>
            </>
          )}
        </Link>
      ))}
    </nav>
  );
}
