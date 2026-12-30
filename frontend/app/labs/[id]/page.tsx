import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import LabDetailClient from "./LabDetailClient";
import { createContentMetadata } from "@/lib/contentMetadata";
import { getPublicContent } from "@/lib/publicContent";
import { site } from "@/lib/site";

type PageProps = { params: { id: string } };

async function getLab(identifier: string) {
  return getPublicContent("lab", identifier);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const lab = await getLab(params.id);
  if (!lab) {
    return {
      title: `Lab not found | ${site.name}`,
      robots: { index: false, follow: false },
    };
  }
  const slug = lab.slug || params.id;
  return createContentMetadata(lab, {
    kind: "lab",
    canonicalPath: `/labs/${encodeURIComponent(slug)}`,
  });
}

export default async function LabPage({ params }: PageProps) {
  const lab = await getLab(params.id);
  if (!lab) notFound();
  if (lab.slug && lab.slug !== params.id) {
    redirect(`/labs/${encodeURIComponent(lab.slug)}`);
  }
  return <LabDetailClient params={{ id: params.id }} />;
}
