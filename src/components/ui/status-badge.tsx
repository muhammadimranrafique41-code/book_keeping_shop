import { cn } from "@/lib/cn";

type Tone = "success" | "warning" | "danger" | "info" | "muted" | "primary";

const toneClass: Record<Tone, string> = {
  success: "bg-success/10 text-success border-success/20",
  warning: "bg-primary/10 text-primary border-primary/30",
  danger: "bg-danger/10 text-danger border-danger/30",
  info: "bg-secondary/10 text-secondary-400 border-secondary/30",
  muted: "bg-card-2 text-text-secondary border-border",
  primary: "bg-primary/15 text-primary border-primary/40",
};

export function StatusBadge({
  tone = "muted",
  children,
  dot = true,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tabular",
        toneClass[tone],
        className,
      )}
    >
      {dot && (
        <span
          className={cn("h-1.5 w-1.5 rounded-full", {
            "bg-success animate-pulse-dot": tone === "success",
            "bg-primary": tone === "warning" || tone === "primary",
            "bg-danger": tone === "danger",
            "bg-secondary-400": tone === "info",
            "bg-text-muted": tone === "muted",
          })}
        />
      )}
      {children}
    </span>
  );
}
