import { cn } from "@/lib/utils";
import { useActor } from "@caffeineai/core-infrastructure";
import { useQueries } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Building2,
  ClipboardList,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  Package,
  PackageCheck,
  ShoppingCart,
  Upload,
  UserCog,
} from "lucide-react";
import { Role } from "../backend";
import { useAuthContext } from "../context/AuthContext";
import { useMessageReadState } from "../hooks/useMessageReadState";
import { useOrdersList } from "../hooks/useOrders";
import { actorFactory } from "../lib/actor";
import type { Message } from "../types";

interface NavLinkProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  badge?: number;
  onClick?: () => void;
}

function NavLink({ to, icon, label, badge, onClick }: NavLinkProps) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium",
        "text-[oklch(var(--sidebar-foreground)/0.7)] hover:text-[oklch(var(--sidebar-foreground))]",
        "hover:bg-[oklch(var(--sidebar-primary)/0.15)] transition-smooth",
        "[&.active]:bg-[oklch(var(--sidebar-primary)/0.2)] [&.active]:text-[oklch(var(--sidebar-foreground))]",
        "[&.active]:border-l-2 [&.active]:border-[oklch(var(--sidebar-primary))]",
      )}
      activeProps={{ className: "active" }}
      data-ocid={`nav-link-${label.toLowerCase().replace(/\s+/g, "-")}`}
    >
      <span className="w-5 h-5 flex-shrink-0">{icon}</span>
      <span className="flex-1">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span
          className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold leading-none"
          aria-label={`${badge} unread`}
          data-ocid="nav-inbox-badge"
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );
}

// Badge-aware inbox link — only rendered for user role
function InboxNavLink({ onClick }: { onClick?: () => void }) {
  const { actor, isFetching: actorFetching } = useActor(actorFactory);
  const { data: orders } = useOrdersList();
  const { unreadCount } = useMessageReadState();

  const orderIds = (orders ?? []).map((o) => o.id);
  const messageQueries = useQueries({
    queries: orderIds.map((orderId) => ({
      queryKey: ["messages", "order", orderId.toString()],
      queryFn: async (): Promise<Message[]> => {
        if (!actor) return [];
        return actor.listOrderMessages(orderId);
      },
      enabled: !!actor && !actorFetching,
      staleTime: 30 * 1000,
    })),
  });

  const allIds = messageQueries.flatMap((q) =>
    (q.data ?? []).map((m: Message) => m.id.toString()),
  );
  const badge = unreadCount(allIds);

  return (
    <NavLink
      to="/inbox"
      icon={<Inbox size={18} />}
      label="Inbox"
      badge={badge}
      onClick={onClick}
    />
  );
}

interface NavigationProps {
  onNavigate?: () => void;
}

export function Navigation({ onNavigate }: NavigationProps) {
  const { role } = useAuthContext();

  const adminLinks = [
    { to: "/", icon: <LayoutDashboard size={18} />, label: "Dashboard" },
    { to: "/catalog", icon: <BookOpen size={18} />, label: "Catalog" },
    {
      to: "/admin/suppliers",
      icon: <Building2 size={18} />,
      label: "Suppliers",
    },
    { to: "/admin/products", icon: <Package size={18} />, label: "Products" },
    { to: "/admin/orders", icon: <ClipboardList size={18} />, label: "Orders" },
    {
      to: "/admin/messages",
      icon: <MessageSquare size={18} />,
      label: "Messages",
    },
    { to: "/admin/import", icon: <Upload size={18} />, label: "Import Data" },
    {
      to: "/confirmations",
      icon: <PackageCheck size={18} />,
      label: "Confirmations",
    },
    { to: "/profile/edit", icon: <UserCog size={18} />, label: "Edit Profile" },
  ];

  const userStaticLinks = [
    { to: "/", icon: <LayoutDashboard size={18} />, label: "Dashboard" },
    { to: "/catalog", icon: <BookOpen size={18} />, label: "Catalog" },
    { to: "/orders", icon: <ShoppingCart size={18} />, label: "My Orders" },
    {
      to: "/confirmations",
      icon: <PackageCheck size={18} />,
      label: "Confirmations",
    },
    { to: "/profile/edit", icon: <UserCog size={18} />, label: "Edit Profile" },
  ];

  if (role === Role.admin) {
    return (
      <nav className="flex flex-col gap-1 px-3 py-4" data-ocid="sidebar-nav">
        {adminLinks.map((link) => (
          <NavLink
            key={link.to + link.label}
            to={link.to}
            icon={link.icon}
            label={link.label}
            onClick={onNavigate}
          />
        ))}
      </nav>
    );
  }

  return (
    <nav className="flex flex-col gap-1 px-3 py-4" data-ocid="sidebar-nav">
      {userStaticLinks.map((link) => (
        <NavLink
          key={link.to + link.label}
          to={link.to}
          icon={link.icon}
          label={link.label}
          onClick={onNavigate}
        />
      ))}
      <InboxNavLink onClick={onNavigate} />
    </nav>
  );
}
