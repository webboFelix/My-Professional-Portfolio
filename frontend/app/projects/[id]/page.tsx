import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectDetailClient from "./ProjectDetailClient";
import { createContentMetadata } from "@/lib/contentMetadata";
import { getPublicContent } from "@/lib/publicContent";
import { site } from "@/lib/site";

type PageProps = { params: { id: string } };

async function getProject(id: string) {
  return getPublicContent("project", id);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const project = await getProject(params.id);
  if (!project) {
    return {
      title: `Project not found | ${site.name}`,
      robots: { index: false, follow: false },
    };
  }
  return createContentMetadata(project, {
    kind: "project",
    canonicalPath: `/projects/${encodeURIComponent(params.id)}`,
  });
}

export default async function ProjectPage({ params }: PageProps) {
  if (!(await getProject(params.id))) notFound();
  return <ProjectDetailClient params={params} />;
}
