import { cache } from "react";

export type PublicContentKind =
  | "post"
  | "lab"
  | "video"
  | "project"
  | "cheatsheet";

export interface PublicContentSection {
  id: string;
  title: string;
  summary: string;
  published: boolean;
}

export interface PublicContentRecord {
  id?: string;
  slug?: string;
  title: string;
  description?: string;
  excerpt?: string;
  summary?: string;
  coverImage?: string | null;
  thumbnail?: string | null;
  thumbnailUrl?: string | null;
  published?: boolean;
  sections?: PublicContentSection[];
}

type PublicCollection = "posts" | "labs" | "videos" | "projects" | "cheatsheets";

function getApiBase() {
  const configured =
    process.env.BACKEND_API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!configured) {
    throw new Error("The frontend public content API URL is not configured.");
  }

  const url = new URL(configured);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("The frontend public content API URL is invalid.");
  }

  const basePath = url.pathname.replace(/\/+$/, "");
  const apiPath = basePath.endsWith("/api") ? basePath : `${basePath}/api`;
  return { origin: url.origin, apiPath };
}

function getEndpoint(path: string[]) {
  const { origin, apiPath } = getApiBase();
  const suffix = path.map((segment) => encodeURIComponent(segment)).join("/");
  return new URL(`${apiPath}/${suffix}`, origin);
}

async function requestPublicJson(path: string[]): Promise<unknown | null> {
  const response = await fetch(getEndpoint(path), {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Public content request failed (HTTP ${response.status}).`);
  }
  return response.json();
}

function asPublicContent(value: unknown): PublicContentRecord | null {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    !("title" in value) ||
    typeof value.title !== "string"
  ) {
    return null;
  }
  if ("published" in value && value.published === false) return null;
  return value as PublicContentRecord;
}

async function lookupPublicContent(
  kind: PublicContentKind,
  identifier: string,
): Promise<PublicContentRecord | null> {
  const collection: PublicCollection =
    kind === "post"
      ? "posts"
      : kind === "lab"
        ? "labs"
        : kind === "video"
          ? "videos"
          : kind === "project"
            ? "projects"
            : "cheatsheets";

  if (kind === "project") {
    return asPublicContent(
      await requestPublicJson(["portfolio", collection, identifier]),
    );
  }

  if (kind === "lab" || kind === "video") {
    const bySlug = asPublicContent(
      await requestPublicJson([collection, identifier]),
    );
    if (bySlug) return bySlug;
    return asPublicContent(
      await requestPublicJson(["portfolio", collection, identifier]),
    );
  }

  return asPublicContent(
    await requestPublicJson([collection, identifier]),
  );
}

export const getPublicContent = cache(lookupPublicContent);
