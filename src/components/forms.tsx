import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";

/** Error message tied to an input with aria-describedby={`${id}-error`}. */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={`${id}-error`} className="mt-1 text-sm text-coral-600">
      {message}
    </p>
  );
}

export function FormAlert({ tone = "error", children }: { tone?: "error" | "success"; children: ReactNode }) {
  const Icon = tone === "error" ? AlertCircle : CheckCircle2;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-2 rounded-xl p-3 text-sm ${tone === "error" ? "border border-coral-600/30 bg-coral-50 text-coral-600" : "bg-brand-50 text-brand-700"}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

/** Props that link an input to its error message and mark it invalid. */
export function errorProps(id: string, message?: string) {
  return message ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {};
}
