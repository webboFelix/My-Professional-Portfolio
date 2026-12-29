"use client";

import { useState, type FormEvent } from "react";
import axios from "axios";
import { KeyRound, Loader2 } from "lucide-react";
import api from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/providers/ToastProvider";

export default function AccountSettings() {
  const { toast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (newPassword !== confirmation) {
      setError("New passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await api.put("/auth/password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmation("");
      toast("Password changed. Other active sessions were revoked.");
    } catch (changeError: unknown) {
      const message =
        axios.isAxiosError<{ error?: string }>(changeError) &&
        changeError.response?.data?.error;
      setError(typeof message === "string" ? message : "Unable to change password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Account settings"
        description="Update your administrator password."
      />
      <section className="max-w-2xl rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
        <h2 className="text-lg font-semibold text-white">Change password</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Use at least 12 characters. Changing your password signs out other active sessions.
        </p>
        <form onSubmit={changePassword} className="mt-6 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-200">
              Current password
            </span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="control-input w-full text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-200">
              New password
            </span>
            <input
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={1024}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="control-input w-full text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-200">
              Confirm new password
            </span>
            <input
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={1024}
              required
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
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
            disabled={submitting || !currentPassword || !newPassword || !confirmation}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="animate-spin" size={17} />
            ) : (
              <KeyRound size={17} />
            )}
            {submitting ? "Updating..." : "Change password"}
          </button>
        </form>
      </section>
    </div>
  );
}
