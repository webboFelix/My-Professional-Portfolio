import { CheatsheetIndexPage } from "@/components/Cheatsheets/CheatsheetIndexPage";
import { DashboardWorkspace } from "@/components/Cheatsheets/DashboardWorkspace";

export default function Page({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const view =
    typeof searchParams?.view === "string" ? searchParams.view : "dashboard";
  if (view === "dashboard") return <DashboardWorkspace />;
  return <CheatsheetIndexPage initialView={view} />;
}
