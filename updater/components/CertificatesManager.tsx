"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  ArrowUpRight,
  Award,
  Check,
  FileBadge,
  Loader2,
  LogOut,
  RefreshCw,
  Upload,
} from "lucide-react";
import api from "@/lib/api";
import { Badge } from "@/components/ui/Badge";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/Input";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/providers/ToastProvider";

interface Certificate {
  id: string;
  title: string;
  issuer: string;
  description: string | null;
  credentialId: string | null;
  credentialUrl: string | null;
  certificateFileUrl: string;
  thumbnailUrl: string | null;
  issueDate: string;
  expiryDate: string | null;
  doesNotExpire: boolean;
  skills: string[];
  category: string | null;
  verificationStatus: string;
  isFeatured: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  status: "draft" | "published";
}

interface CertificatePage {
  items: Certificate[];
  total: number;
  page: number;
  limit: number;
}

function requestError(error: unknown, fallback: string) {
  return axios.isAxiosError<{ error?: string }>(error) && error.response?.data?.error
    ? error.response.data.error
    : fallback;
}

export default function CertificatesManager() {
  const { toast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [loginToken, setLoginToken] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    title: "",
    issuer: "",
    issueDate: "",
    expiryDate: "",
    doesNotExpire: false,
    category: "",
    credentialId: "",
    credentialUrl: "",
    description: "",
    skills: "",
    verificationStatus: "not_provided",
    status: "draft" as "draft" | "published",
    isFeatured: false,
    displayOrder: 0,
  });

  const loadCertificates = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get<CertificatePage>(
        "/certificate-admin/certificates",
      );
      setCertificates(response.data.items);
      setTotal(response.data.total);
      setAuthenticated(true);
    } catch (loadError: unknown) {
      if (axios.isAxiosError(loadError) && loadError.response?.status === 401) {
        setAuthenticated(false);
      } else {
        setError(requestError(loadError, "Unable to load certificates."));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadInitialCertificates() {
      try {
        const response = await api.get<CertificatePage>(
          "/certificate-admin/certificates",
        );
        if (active) {
          setCertificates(response.data.items);
          setTotal(response.data.total);
          setAuthenticated(true);
        }
      } catch (loadError: unknown) {
        if (!active) return;
        if (axios.isAxiosError(loadError) && loadError.response?.status === 401) {
          setAuthenticated(false);
        } else {
          setError(requestError(loadError, "Unable to load certificates."));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadInitialCertificates();
    return () => {
      active = false;
    };
  }, []);

  const signIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoggingIn(true);
    setError("");
    try {
      await api.post("/certificate-admin/session", { token: loginToken });
      setLoginToken("");
      setAuthenticated(true);
      await loadCertificates();
    } catch (loginError: unknown) {
      setError(requestError(loginError, "Unable to start certificate admin session."));
    } finally {
      setLoggingIn(false);
    }
  };

  const signOut = async () => {
    try {
      await api.delete("/certificate-admin/session");
      setAuthenticated(false);
      setCertificates([]);
      setTotal(0);
    } catch (logoutError: unknown) {
      setError(requestError(logoutError, "Unable to end the admin session."));
    }
  };

  const uploadCertificate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedFile) {
      setError("Choose a PDF or image file for the certificate.");
      return;
    }

    setSubmitting(true);
    setError("");
    const data = new FormData();
    data.append("file", selectedFile);
    data.append(
      "metadata",
      JSON.stringify({
        ...form,
        skills: form.skills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean),
        expiryDate: form.doesNotExpire ? null : form.expiryDate || null,
      }),
    );

    try {
      await api.post("/certificate-admin/certificates", data, {
        timeout: 120_000,
      });
      toast("Certificate uploaded");
      setForm({
        title: "",
        issuer: "",
        issueDate: "",
        expiryDate: "",
        doesNotExpire: false,
        category: "",
        credentialId: "",
        credentialUrl: "",
        description: "",
        skills: "",
        verificationStatus: "not_provided",
        status: "draft",
        isFeatured: false,
        displayOrder: 0,
      });
      setSelectedFile(null);
      if (fileInput.current) fileInput.current.value = "";
      await loadCertificates();
    } catch (uploadError: unknown) {
      setError(requestError(uploadError, "Unable to upload the certificate."));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (certificate: Certificate) => {
    const status = certificate.status === "published" ? "draft" : "published";
    setUpdatingId(certificate.id);
    setError("");
    try {
      const response = await api.patch<Certificate>(
        `/certificate-admin/certificates/${encodeURIComponent(certificate.id)}/status`,
        { status },
      );
      setCertificates((current) =>
        current.map((item) =>
          item.id === certificate.id ? response.data : item,
        ),
      );
      toast(status === "published" ? "Certificate published" : "Certificate moved to drafts");
    } catch (updateError: unknown) {
      setError(requestError(updateError, "Unable to update certificate status."));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Certifications"
        description="Upload, organize, and publish professional certifications."
      />

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {!authenticated ? (
        <section className="mx-auto max-w-lg rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-xl shadow-black/20 sm:p-8">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
            <Award size={22} />
          </div>
          <h2 className="text-xl font-semibold text-white">Private certificate manager</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Enter the server-configured certificate admin token. It is exchanged for a
            short-lived, HTTP-only session and is not stored in the browser.
          </p>
          <form onSubmit={signIn} className="mt-6 space-y-4">
            <Input
              label="Admin token"
              type="password"
              autoComplete="current-password"
              value={loginToken}
              onChange={(event) => setLoginToken(event.target.value)}
              required
            />
            <button
              type="submit"
              disabled={loggingIn || !loginToken}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loggingIn ? <Loader2 className="animate-spin" size={17} /> : null}
              {loggingIn ? "Verifying..." : "Continue"}
            </button>
          </form>
        </section>
      ) : (
        <>
          <section className="mb-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-white">Add a certificate</h2>
                <p className="mt-1 text-sm text-slate-400">
                  PDF, PNG, JPG, or WebP · maximum 10 MB
                </p>
              </div>
              <button
                type="button"
                onClick={signOut}
                className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-lg border border-white/10 px-3 text-sm text-slate-300 transition hover:border-white/20 hover:text-white"
              >
                <LogOut size={15} />
                Sign out
              </button>
            </div>

            <form onSubmit={uploadCertificate} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <Input
                  label="Certificate name"
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, title: event.target.value }))
                  }
                  maxLength={256}
                  required
                />
                <Input
                  label="Issuing organization"
                  value={form.issuer}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, issuer: event.target.value }))
                  }
                  maxLength={256}
                  required
                />
                <Input
                  label="Issue date"
                  type="date"
                  value={form.issueDate}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, issueDate: event.target.value }))
                  }
                  required
                />
                <Input
                  label="Expiry date"
                  type="date"
                  value={form.expiryDate}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, expiryDate: event.target.value }))
                  }
                  disabled={form.doesNotExpire}
                />
                <Input
                  label="Category"
                  value={form.category}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, category: event.target.value }))
                  }
                  maxLength={80}
                  placeholder="Cloud security"
                />
                <Input
                  label="Credential ID"
                  value={form.credentialId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, credentialId: event.target.value }))
                  }
                  maxLength={256}
                />
                <Input
                  label="Verification URL"
                  type="url"
                  value={form.credentialUrl}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, credentialUrl: event.target.value }))
                  }
                  placeholder="https://..."
                />
                <Input
                  label="Skills (comma separated)"
                  value={form.skills}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, skills: event.target.value }))
                  }
                  placeholder="Cloud security, IAM"
                />
                <Select
                  label="Verification status"
                  value={form.verificationStatus}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      verificationStatus: event.target.value,
                    }))
                  }
                >
                  <option value="not_provided">Not provided</option>
                  <option value="link_available">Verification link available</option>
                  <option value="manually_verified">Manually verified</option>
                  <option value="unavailable">Unavailable</option>
                </Select>
                <div className="space-y-2">
                  <label htmlFor="certificate-status" className="block text-sm font-medium text-gray-200">
                    Publication status
                  </label>
                  <select
                    id="certificate-status"
                    className="control-input w-full text-sm"
                    value={form.status}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        status:
                          event.target.value === "published"
                            ? "published"
                            : "draft",
                      }))
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>
              </div>

              <Textarea
                label="Description"
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
                maxLength={5000}
                rows={4}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <Checkbox
                  label="This certificate does not expire"
                  checked={form.doesNotExpire}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      doesNotExpire: event.target.checked,
                      expiryDate: event.target.checked ? "" : current.expiryDate,
                    }))
                  }
                />
                <Checkbox
                  label="Feature this certificate"
                  checked={form.isFeatured}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, isFeatured: event.target.checked }))
                  }
                />
              </div>

              <label className="block rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-5 transition hover:border-cyan-400/40">
                <span className="mb-2 block text-sm font-medium text-gray-200">
                  Certificate file
                </span>
                <span className="flex items-center gap-2 text-sm text-slate-400">
                  <FileBadge size={17} className="text-cyan-300" />
                  {selectedFile
                    ? `${selectedFile.name} · ${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`
                    : "Choose PDF, PNG, JPG, or WebP"}
                </span>
                <input
                  ref={fileInput}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                  onChange={(event) =>
                    setSelectedFile(event.target.files?.[0] || null)
                  }
                  className="mt-3 block w-full text-sm text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-400/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-cyan-200 hover:file:bg-cyan-400/20"
                  required
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="animate-spin" size={17} />
                ) : (
                  <Upload size={17} />
                )}
                {submitting ? "Uploading..." : "Upload certificate"}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-white">Saved certificates</h2>
                <p className="mt-1 text-sm text-slate-400">{total} total</p>
              </div>
              <button
                type="button"
                onClick={() => void loadCertificates()}
                disabled={loading}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-300 transition hover:border-white/20 hover:text-white disabled:opacity-50"
              >
                <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>
            </div>

            {loading ? (
              <LoadingSkeleton rows={3} />
            ) : certificates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 p-8 text-center">
                <Award className="mx-auto text-slate-500" size={28} />
                <p className="mt-3 text-sm font-medium text-slate-300">No certificates yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Uploaded certificates will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {certificates.map((certificate) => (
                  <article
                    key={certificate.id}
                    className="flex flex-col gap-4 rounded-xl border border-white/[0.07] bg-black/10 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-white">{certificate.title}</h3>
                        <Badge variant={certificate.status === "published" ? "success" : "warning"}>
                          {certificate.status}
                        </Badge>
                        {certificate.isFeatured && <Badge variant="info">Featured</Badge>}
                      </div>
                      <p className="mt-1 text-sm text-slate-400">
                        {certificate.issuer} · issued {certificate.issueDate}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <a
                        href={certificate.certificateFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs font-medium text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-200"
                      >
                        View file <ArrowUpRight size={14} />
                      </a>
                      <button
                        type="button"
                        onClick={() => void toggleStatus(certificate)}
                        disabled={updatingId === certificate.id}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:text-white disabled:opacity-50"
                      >
                        {updatingId === certificate.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : certificate.status === "published" ? (
                          <Check size={14} />
                        ) : (
                          <Upload size={14} />
                        )}
                        {certificate.status === "published" ? "Move to draft" : "Publish"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
