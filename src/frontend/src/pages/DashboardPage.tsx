import { Link } from "@tanstack/react-router";
import {
  Building2,
  ClipboardList,
  MessageSquare,
  Package,
  PackageCheck,
  ShoppingCart,
  Users,
} from "lucide-react";
import { Badge } from "../components/ui/badge";
import { Card } from "../components/ui/card";
import { useAuthContext } from "../context/AuthContext";

interface QuickLinkCardProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  description: string;
  badge?: string;
}

function QuickLinkCard({
  to,
  icon,
  label,
  description,
  badge,
}: QuickLinkCardProps) {
  return (
    <Link
      to={to}
      className="group block"
      data-ocid={`quicklink-${label.toLowerCase().replace(/\s+/g, "-")}`}
    >
      <Card className="p-5 border border-border bg-card hover:border-primary/40 hover:shadow-elevated transition-smooth cursor-pointer h-full">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 text-primary group-hover:bg-primary/15 transition-smooth">
            {icon}
          </div>
          {badge && (
            <Badge className="text-xs bg-accent/20 text-accent-foreground border-accent/30">
              {badge}
            </Badge>
          )}
        </div>
        <p className="font-display font-semibold text-foreground text-sm mb-1">
          {label}
        </p>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {description}
        </p>
      </Card>
    </Link>
  );
}

const ADMIN_LINKS: QuickLinkCardProps[] = [
  {
    to: "/admin/suppliers",
    icon: <Building2 size={18} />,
    label: "Suppliers",
    description: "Manage your supplier directory and contacts.",
  },
  {
    to: "/admin/products",
    icon: <Package size={18} />,
    label: "Products",
    description: "Define products, pricing, and package quantities.",
  },
  {
    to: "/admin/orders",
    icon: <ClipboardList size={18} />,
    label: "Orders",
    description: "Aggregate member orders and manage group buys.",
  },
  {
    to: "/admin/messages",
    icon: <MessageSquare size={18} />,
    label: "Messages",
    description: "Communicate updates and notifications to members.",
  },
];

const USER_LINKS: QuickLinkCardProps[] = [
  {
    to: "/orders",
    icon: <ShoppingCart size={18} />,
    label: "My Orders",
    description: "View and manage your group buy participation.",
  },
  {
    to: "/confirmations",
    icon: <PackageCheck size={18} />,
    label: "Confirmations",
    description: "Track confirmed orders and delivery details.",
  },
];

export function DashboardPage() {
  const { user, isAdmin } = useAuthContext();

  const displayName = user?.name || "there";
  const quickLinks = isAdmin ? ADMIN_LINKS : USER_LINKS;

  return (
    <div className="p-6 max-w-4xl mx-auto" data-ocid="dashboard-page">
      {/* Welcome header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 text-primary">
            <Users size={18} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
              {isAdmin ? "Admin Dashboard" : "Member Dashboard"}
            </p>
            <h1 className="text-2xl font-display font-bold text-foreground leading-tight">
              Welcome back, {displayName}!
            </h1>
          </div>
        </div>
      </div>

      {/* Status banner */}
      <div className="bg-muted/40 border border-border rounded-xl p-5 mb-8">
        <div className="flex items-start gap-3">
          <div className="w-2 h-2 rounded-full bg-accent mt-1.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-foreground mb-0.5">
              {isAdmin ? "Group ordering is live" : "You're in!"}
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {isAdmin
                ? "Suppliers, products, and group buy orders are ready to manage. Create an order for a supplier and let members join."
                : "Your account is active. Browse open group orders and add your quantities to participate."}
            </p>
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">
          {isAdmin ? "Manage" : "My Activity"}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {quickLinks.map((link) => (
            <QuickLinkCard key={link.to} {...link} />
          ))}
        </div>
      </div>
    </div>
  );
}
