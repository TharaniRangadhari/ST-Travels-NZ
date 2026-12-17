"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogIn, UserPlus } from "lucide-react";
import { api } from "@/lib/api-client";
import { errorProps, FieldError, FormAlert } from "@/components/forms";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const signup = mode === "signup";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    setFields({});
    const res = await api<{ user: { role: string } }>(`/api/auth/${mode}`, { body: signup ? form : { email: form.email, password: form.password } });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      setFields(res.fields);
      return;
    }
    const fallback = res.data.user.role === "advisor" ? "/advisor" : "/trips";
    router.replace(next === "/trips" ? fallback : next);
    router.refresh();
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <form onSubmit={submit} noValidate className="card space-y-4 p-6 shadow-sm">
      {error && <FormAlert>{error}</FormAlert>}
      {signup && (
        <div>
          <label className="label" htmlFor="name">Your name</label>
          <input id="name" className="input" autoComplete="name" required value={form.name} onChange={set("name")} {...errorProps("name", fields.name)} />
          <FieldError id="name" message={fields.name} />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" className="input" autoComplete="email" required value={form.email} onChange={set("email")} {...errorProps("email", fields.email)} />
        <FieldError id="email" message={fields.email} />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          className="input"
          autoComplete={signup ? "new-password" : "current-password"}
          required
          minLength={signup ? 10 : undefined}
          value={form.password}
          onChange={set("password")}
          {...errorProps("password", fields.password)}
          aria-describedby={[signup && "password-hint", fields.password && "password-error"].filter(Boolean).join(" ") || undefined}
        />
        {signup && <p id="password-hint" className="mt-1 text-xs text-muted">At least 10 characters, with a letter and a number.</p>}
        <FieldError id="password" message={fields.password} />
      </div>
      <button className="btn-primary w-full py-3" disabled={pending}>
        {signup ? <UserPlus className="h-4 w-4" aria-hidden /> : <LogIn className="h-4 w-4" aria-hidden />}
        {pending ? "Please wait…" : signup ? "Create account" : "Sign in"}
      </button>
      <p className="text-center text-sm text-ink-soft">
        {signup ? "Already have an account? " : "New to TS Trip Hub? "}
        <Link href={`/${signup ? "login" : "signup"}${next !== "/trips" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand-700 underline">
          {signup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
