import { cn } from "@/lib/cn";

interface SectionProps {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function Section({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
}: SectionProps) {
  return (
    <section className={cn("surface overflow-hidden fade-in", className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            {title && (
              <h3 className="font-display text-lg font-semibold text-text-primary">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs text-text-secondary">{subtitle}</p>
            )}
          </div>
          {action}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}
