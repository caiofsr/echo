import type { ReactNode } from "react";
import { cn } from "cn";
import { EchoIcon, type IconName } from "./icons";

/** The one empty state of the product: icon, what is missing, the way out. */
export function EmptyState({
  icon,
  title,
  description,
  actions,
  compact = false,
  headingLevel = 2,
  className,
}: {
  icon: IconName;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  compact?: boolean;
  headingLevel?: 1 | 2 | 3;
  className?: string;
}) {
  const Heading = (["h1", "h2", "h3"] as const)[headingLevel - 1];
  return (
    <div
      className={cn("empty-state", compact && "empty-state-compact", className)}
    >
      <EchoIcon name={icon} size={compact ? 56 : 72} />
      <Heading>{title}</Heading>
      {description && <p>{description}</p>}
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}
