import type { Metadata } from "next";
import { site } from "@/lib/site";
import type {
  PublicContentKind,
  PublicContentRecord,
} from "@/lib/publicContent";

export function getSiteOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const url = new URL(configured || "http://localhost:3000");
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be an HTTP(S) site origin.");
  }
  return new URL(url.origin);
}

function resolveImage(value: string | null | undefined, origin: URL) {
  const candidate = value?.trim() || "/icons/icon-512.png";
  try {
    const image = new URL(candidate, origin);
    if (image.protocol === "https:" || image.protocol === "http:") {
      return image;
    }
  } catch {
    return new URL("/icons/icon-512.png", origin);
  }
  return new URL("/icons/icon-512.png", origin);
}

export function createContentMetadata(
  content: PublicContentRecord,
  options: { kind: PublicContentKind; canonicalPath: string; title?: string; description?: string },
): Metadata {
  const origin = getSiteOrigin();
  const canonicalUrl = new URL(options.canonicalPath, origin);
  if (canonicalUrl.origin !== origin.origin) {
    throw new Error("Content canonical paths must be same-origin.");
  }

  const title = options.title?.trim() || content.title;
  const description =
    options.description?.trim() ||
    content.description?.trim() ||
    content.excerpt?.trim() ||
    content.summary?.trim() ||
    site.tagline;
  const image = resolveImage(
    content.coverImage || content.thumbnailUrl || content.thumbnail,
    origin,
  );
  const openGraphType =
    options.kind === "post" ||
    options.kind === "lab" ||
    options.kind === "cheatsheet"
      ? "article"
      : "website";

  return {
    title: `${title} | ${site.name}`,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: openGraphType,
      siteName: site.name,
      title,
      description,
      url: canonicalUrl,
      images: [{ url: image, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
