"use client";

import { cn } from "@/lib/cn";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

type ToastTone = "success" | "error" | "info";
interface Toast {
  id: number;
  tone: ToastTone;
  title: string;
  body?: string;
}

interface ToastContextValue {
  push: (t: Omit<Toast, "id">) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback<ToastContextValue["push"]>(
    (t) => {
      const id = nextId++;
      setToasts((prev) => [...prev, { ...t, id }]);
      window.setTimeout(() => remove(id), 4500);
    },
    [remove],
  );

  // Listen for axios 401s broadcast by axiosClient via a CustomEvent so
  // any async failure surfaces a visible toast instead of silently failing.
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ message: string }>).detail;
      push({
        tone: "error",
        title: "Session expired",
        body: detail?.message ?? "Please sign in again.",
      });
    };
    window.addEventListener("bks:auth-expired", handler);
    return () => window.removeEventListener("bks:auth-expired", handler);
  }, [push]);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onClose={() => remove(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({
  toast,
  onClose,
}: {
  toast: Toast;
  onClose: () => void;
}) {
  return (
    <div
      role="status"
      className={cn(
        "pointer-events-auto fade-in surface flex items-start gap-3 px-4 py-3 shadow-2xl border-l-4",
        toast.tone === "success" && "border-l-success",
        toast.tone === "error" && "border-l-danger",
        toast.tone === "info" && "border-l-secondary-400",
      )}
    >
      <div
        className={cn(
          "rounded-md p-1 mt-0.5 ring-1",
          toast.tone === "success" && "bg-success/10 ring-success/30 text-success",
          toast.tone === "error" && "bg-danger/10 ring-danger/30 text-danger",
          toast.tone === "info" && "bg-secondary/10 ring-secondary/30 text-secondary-400",
        )}
      >
        {toast.tone === "success" ? (
          <CheckCircle2 className="h-3.5 w-3.5" />
        ) : (
          <AlertTriangle className="h-3.5 w-3.5" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-text-primary">{toast.title}</p>
        {toast.body && (
          <p className="text-xs text-text-secondary mt-0.5">{toast.body}</p>
        )}
      </div>
      <button
        onClick={onClose}
        className="text-text-muted hover:text-text-primary"
        aria-label="Dismiss"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
