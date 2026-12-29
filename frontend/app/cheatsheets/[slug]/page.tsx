import { DisciplineWorkspace } from "@/components/Cheatsheets/DisciplineWorkspace";

export default function DisciplinePage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const section =
    typeof searchParams?.section === "string" ? searchParams.section : "";
  const technology =
    typeof searchParams?.technology === "string" ? searchParams.technology : "";
  return (
    <DisciplineWorkspace
      slug={params.slug}
      initialSectionId={section}
      initialTechnology={technology}
    />
  );
}
