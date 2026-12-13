import type { ReactNode } from "react";
import { cn } from "cn";

/** A whole-app or whole-section message. A problem with one item goes inline on it. */
export function Banner({
  tone = "info",
  title,
  description,
  action,
  role,
  className,
}: {
  tone?: "info" | "warning" | "error";
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  role?: "alert" | "status";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "banner",
        tone === "warning" && "banner-warning",
        tone === "error" && "banner-error",
        className,
      )}
      role={role ?? (tone === "info" ? "status" : undefined)}
    >
      <div className="banner-copy">
        <strong>{title}</strong>
        {description && (
          <>
            {" "}
            <p>{description}</p>
          </>
        )}
      </div>
      {action}
    </div>
  );
}
