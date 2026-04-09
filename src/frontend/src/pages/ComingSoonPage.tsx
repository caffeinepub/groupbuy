import type { ReactNode } from "react";
import { Badge } from "../components/ui/badge";

interface ComingSoonPageProps {
  icon: ReactNode;
  title: string;
  description: string;
  phase?: string;
}

export function ComingSoonPage({
  icon,
  title,
  description,
  phase,
}: ComingSoonPageProps) {
  return (
    <div className="p-6 max-w-3xl mx-auto" data-ocid="coming-soon-page">
      {/* Page header */}
      <div className="flex items-center gap-2 mb-8">
        <h1 className="text-2xl font-display font-bold text-foreground tracking-tight">
          {title}
        </h1>
        {phase && (
          <Badge className="bg-accent/20 text-accent-foreground border-accent/30 text-xs">
            {phase}
          </Badge>
        )}
      </div>

      {/* Empty state */}
      <div className="flex flex-col items-center justify-center text-center bg-card border border-dashed border-border rounded-2xl py-20 px-8">
        <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 text-primary mb-5">
          {icon}
        </div>

        <h2 className="text-xl font-display font-semibold text-foreground mb-3">
          Coming Soon
        </h2>

        <p className="text-muted-foreground text-sm leading-relaxed max-w-sm">
          {description}
        </p>

        {phase && (
          <div className="mt-6 inline-flex items-center gap-2 bg-muted/60 text-muted-foreground text-xs font-medium px-4 py-2 rounded-full border border-border">
            <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
            Planned for {phase}
          </div>
        )}
      </div>
    </div>
  );
}
