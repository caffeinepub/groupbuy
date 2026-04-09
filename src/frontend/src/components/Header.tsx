import { cn } from "@/lib/utils";
import { LogOut, Menu, ShoppingBasket } from "lucide-react";
import { Role } from "../backend";
import { useAuthContext } from "../context/AuthContext";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface HeaderProps {
  onMenuToggle?: () => void;
  showMenu?: boolean;
}

export function Header({ onMenuToggle, showMenu = false }: HeaderProps) {
  const { user, role, isAuthenticated, login, logout } = useAuthContext();

  const displayName = user?.name || "Member";
  const isAdmin = role === Role.admin;

  return (
    <header
      className="bg-card border-b border-border shadow-subtle h-16 flex items-center px-4 gap-3 sticky top-0 z-40"
      data-ocid="app-header"
    >
      {showMenu && isAuthenticated && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuToggle}
          aria-label="Toggle navigation menu"
          className="flex-shrink-0"
          data-ocid="menu-toggle"
        >
          <Menu size={20} />
        </Button>
      )}

      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground flex-shrink-0">
          <ShoppingBasket size={16} />
        </div>
        <span className="font-display font-semibold text-lg text-foreground tracking-tight hidden sm:block">
          GroupBuy
        </span>
      </div>

      {isAuthenticated ? (
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground hidden md:block">
              {displayName}
            </span>
            <Badge
              className={cn(
                "text-xs font-semibold px-2.5 py-0.5",
                isAdmin
                  ? "bg-accent text-accent-foreground border-accent/40"
                  : "bg-secondary/20 text-secondary-foreground border-secondary/30",
              )}
              data-ocid="role-badge"
            >
              {isAdmin ? "Admin" : "Member"}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="gap-1.5 text-muted-foreground hover:text-foreground"
            data-ocid="logout-button"
          >
            <LogOut size={15} />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      ) : (
        <Button
          size="sm"
          onClick={login}
          className="bg-primary text-primary-foreground hover:bg-primary/90"
          data-ocid="signin-button"
        >
          Sign in
        </Button>
      )}
    </header>
  );
}
