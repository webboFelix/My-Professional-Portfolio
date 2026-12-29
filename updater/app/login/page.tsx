"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { KeyRound, Loader2, ShieldCheck } from "lucide-react";
import api from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/auth/login", { email, password });
      setPassword("");
      router.replace("/");
      router.refresh();
    } catch (loginError: unknown) {
      const message =
        axios.isAxiosError<{ error?: string }>(loginError) &&
        loginError.response?.data?.error;
      setError(typeof message === "string" ? message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0a1220]/90 p-7 shadow-2xl shadow-black/40 sm:p-9">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 text-cyan-200">
          <ShieldCheck size={23} />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
          Private workspace
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-white">
          Administrator sign in
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Sign in with your administrator account to manage portfolio content.
        </p>

        <form onSubmit={signIn} className="mt-7 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-200">
              Email
            </span>
            <input
              type="email"
              name="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="control-input w-full text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-200">
              Password
            </span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              maxLength={1024}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="control-input w-full text-sm"
            />
          </label>
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200"
            >
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting || !email || !password}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="animate-spin" size={17} />
            ) : (
              <KeyRound size={17} />
            )}
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-slate-500">
          Access is restricted to the provisioned administrator.
        </p>
      </section>
    </main>
  );
}
