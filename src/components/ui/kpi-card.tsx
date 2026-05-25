import { cn } from "@/lib/cn";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string;
  delta?: number;
  deltaLabel?: string;
  icon?: LucideIcon;
  accent?: "amber" | "sky" | "teal" | "violet";
  spark?: number[];
}

const accentMap = {
  amber: { bg: "bg-primary/10", text: "text-primary", ring: "ring-primary/30" },
  sky: { bg: "bg-secondary/10", text: "text-secondary-400", ring: "ring-secondary/30" },
  teal: { bg: "bg-teal-500/10", text: "text-teal-400", ring: "ring-teal-500/30" },
  violet: { bg: "bg-violet-500/10", text: "text-violet-400", ring: "ring-violet-500/30" },
} as const;

function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const w = 96;
  const h = 28;
  const step = w / (data.length - 1);
  const points = data
    .map((v, i) => `${i * step},${h - ((v - min) / range) * h}`)
    .join(" ");

  return (
    <svg width={w} height={h} className="opacity-80">
      <defs>
        <linearGradient id={`sg-${color}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
      <polygon points={`0,${h} ${points} ${w},${h}`} fill={`url(#sg-${color})`} />
    </svg>
  );
}

export function KpiCard({
  label,
  value,
  delta,
  deltaLabel,
  icon: Icon,
  accent = "amber",
  spark,
}: KpiCardProps) {
  const cls = accentMap[accent];
  const positive = (delta ?? 0) >= 0;

  return (
    <div className="surface p-5 transition hover:border-border-2 group">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-text-secondary">
            {label}
          </p>
          <p className="font-display text-3xl font-bold text-text-primary tabular leading-tight">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={cn("rounded-lg p-2.5 ring-1", cls.bg, cls.ring)}>
            <Icon className={cn("h-4 w-4", cls.text)} strokeWidth={2} />
          </div>
        )}
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        {typeof delta === "number" && (
          <div className="flex items-center gap-1.5 text-xs">
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold tabular",
                positive
                  ? "bg-success/10 text-success"
                  : "bg-danger/10 text-danger",
              )}
            >
              {positive ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {positive ? "+" : ""}
              {delta.toFixed(1)}%
            </span>
            {deltaLabel && (
              <span className="text-text-muted">{deltaLabel}</span>
            )}
          </div>
        )}
        {spark && spark.length > 0 && (
          <Sparkline
            data={spark}
            color={accent === "amber" ? "#f59e0b" : accent === "sky" ? "#0ea5e9" : accent === "teal" ? "#14b8a6" : "#a78bfa"}
          />
        )}
      </div>
    </div>
  );
}
