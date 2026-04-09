import { cn } from "@/lib/utils";
import { type ReactNode, useState } from "react";
import { useAuthContext } from "../context/AuthContext";
import { useIsMobile } from "../hooks/use-mobile";
import { Header } from "./Header";
import { Navigation } from "./Navigation";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const isMobile = useIsMobile();
  const { isAuthenticated } = useAuthContext();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const closeSidebar = () => setSidebarOpen(false);
  const toggleSidebar = () => setSidebarOpen((v) => !v);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header onMenuToggle={toggleSidebar} showMenu={isMobile} />

      <div className="flex flex-1 overflow-hidden">
        {/* Desktop sidebar */}
        {isAuthenticated && !isMobile && (
          <aside
            className="w-60 flex-shrink-0 bg-[oklch(var(--sidebar))] border-r border-[oklch(var(--sidebar-border))] min-h-[calc(100vh-4rem)] sticky top-16 self-start"
            data-ocid="sidebar-desktop"
          >
            <Navigation />
            <div className="px-4 py-3 border-t border-[oklch(var(--sidebar-border))] mt-auto">
              <p className="text-xs text-[oklch(var(--sidebar-foreground)/0.4)] text-center">
                © {new Date().getFullYear()}.{" "}
                <a
                  href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  caffeine.ai
                </a>
              </p>
            </div>
          </aside>
        )}

        {/* Mobile sidebar overlay */}
        {isAuthenticated && isMobile && sidebarOpen && (
          <>
            <div
              className="fixed inset-0 bg-foreground/20 z-30 backdrop-blur-sm"
              onClick={closeSidebar}
              onKeyDown={(e) => e.key === "Escape" && closeSidebar()}
              role="button"
              tabIndex={-1}
              aria-label="Close navigation"
            />
            <aside
              className="fixed top-16 left-0 bottom-0 w-64 bg-[oklch(var(--sidebar))] border-r border-[oklch(var(--sidebar-border))] z-40 overflow-y-auto"
              data-ocid="sidebar-mobile"
            >
              <Navigation onNavigate={closeSidebar} />
            </aside>
          </>
        )}

        {/* Main content */}
        <main
          className={cn(
            "flex-1 overflow-auto",
            isAuthenticated && !isMobile ? "min-w-0" : "w-full",
          )}
          data-ocid="main-content"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
