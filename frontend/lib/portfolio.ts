export type PortfolioCollection =
  | "projects"
  | "labs"
  | "posts"
  | "videos"
  | "certificates";

export interface PortfolioRecord {
  id?: string;
  $id?: string;
  title: string;
  [field: string]: unknown;
}

export interface PortfolioPage<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface PortfolioStats {
  projects: number;
  labs: number;
  posts: number;
  videos: number;
  certifications: number;
}

export interface PortfolioFacets {
  categories: string[];
  issuers?: string[];
}

export interface Certificate extends PortfolioRecord {
  id: string;
  issuer: string;
  description?: string | null;
  credentialId?: string | null;
  credentialUrl?: string | null;
  certificateFileUrl?: string | null;
  thumbnailUrl?: string | null;
  issueDate: string;
  expiryDate?: string | null;
  doesNotExpire: boolean;
  skills: string[];
  category?: string | null;
  verificationStatus: string;
  isFeatured: boolean;
}

export class PortfolioApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "PortfolioApiError";
  }
}

async function requestJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 8000);
  const abortFromCaller = () => controller.abort();
  if (signal?.aborted) controller.abort();
  else signal?.addEventListener("abort", abortFromCaller, { once: true });

  try {
    const response = await fetch(path, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) {
      let message = `Portfolio API returned HTTP ${response.status}.`;
      try {
        const body: unknown = await response.json();
        if (
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "string"
        ) {
          message = body.error;
        }
      } catch {
        message = `Portfolio API returned HTTP ${response.status}.`;
      }
      throw new PortfolioApiError(message, response.status);
    }

    try {
      return (await response.json()) as T;
    } catch {
      throw new PortfolioApiError("Portfolio API returned invalid JSON.", response.status);
    }
  } catch (error) {
    if (error instanceof PortfolioApiError) throw error;
    const message =
      signal?.aborted
        ? "Command cancelled."
        : timedOut
          ? "Portfolio API request timed out."
          : "Portfolio API is unavailable.";
    throw new PortfolioApiError(message);
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener("abort", abortFromCaller);
  }
}

function queryString(values: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return params.toString();
}

export function getPortfolioPage<T extends PortfolioRecord>(
  collection: PortfolioCollection,
  {
    page = 1,
    limit = 20,
    search,
    category,
    issuer,
  }: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    issuer?: string;
  } = {},
  signal?: AbortSignal,
) {
  const query = queryString({ page, limit, search, category, issuer });
  const path =
    collection === "certificates"
      ? `/api/certificates?${query}`
      : `/api/portfolio/${collection}?${query}`;
  return requestJson<PortfolioPage<T>>(path, signal);
}

export function getPortfolioRecord<T extends PortfolioRecord>(
  collection: PortfolioCollection,
  id: string,
  signal?: AbortSignal,
) {
  const path =
    collection === "certificates"
      ? `/api/certificates/${encodeURIComponent(id)}`
      : `/api/portfolio/${collection}/${encodeURIComponent(id)}`;
  return requestJson<T>(path, signal);
}

export function getPortfolioFacets(collection: PortfolioCollection, signal?: AbortSignal) {
  const path =
    collection === "certificates"
      ? "/api/certificates/categories"
      : `/api/portfolio/${collection}/categories`;
  return requestJson<PortfolioFacets>(path, signal);
}

export function getPortfolioStats(signal?: AbortSignal) {
  return requestJson<PortfolioStats>("/api/portfolio/stats", signal);
}

export function getPortfolioHealth(signal?: AbortSignal) {
  return requestJson<{ status: string; database: string }>("/api/health", signal);
}
