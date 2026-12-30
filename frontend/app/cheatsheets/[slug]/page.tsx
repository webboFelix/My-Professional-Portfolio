import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DisciplineWorkspace } from "@/components/Cheatsheets/DisciplineWorkspace";
import { createContentMetadata } from "@/lib/contentMetadata";
import { getPublicContent } from "@/lib/publicContent";
import { site } from "@/lib/site";

type PageProps = {
  params: { slug: string };
  searchParams?: Record<string, string | string[] | undefined>;
};

function getSingleParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

async function getDiscipline(slug: string) {
  return getPublicContent("cheatsheet", slug);
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const discipline = await getDiscipline(params.slug);
  if (!discipline) {
    return {
      title: `Cheatsheet not found | ${site.name}`,
      robots: { index: false, follow: false },
    };
  }

  const sectionId = getSingleParam(searchParams?.section);
  const section = discipline.sections?.find(
    (item) => item.id === sectionId && item.published,
  );
  const canonicalPath = section
    ? `/cheatsheets/${encodeURIComponent(params.slug)}?section=${encodeURIComponent(section.id)}`
    : `/cheatsheets/${encodeURIComponent(params.slug)}`;

  return createContentMetadata(discipline, {
    kind: "cheatsheet",
    canonicalPath,
    title: section?.title,
    description: section?.summary,
  });
}

export default async function DisciplinePage({ params, searchParams }: PageProps) {
  const discipline = await getDiscipline(params.slug);
  if (!discipline) notFound();

  const sectionId = getSingleParam(searchParams?.section);
  if (
    sectionId &&
    !discipline.sections?.some((section) => section.id === sectionId && section.published)
  ) {
    redirect(`/cheatsheets/${encodeURIComponent(params.slug)}`);
  }

  const section =
    sectionId;
  const technology =
    getSingleParam(searchParams?.technology);
  return (
    <DisciplineWorkspace
      slug={params.slug}
      initialSectionId={section}
      initialTechnology={technology}
    />
  );
}
