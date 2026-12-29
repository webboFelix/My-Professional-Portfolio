import "@/styles/cheatsheets.css";
import { KnowledgeShell } from "@/components/Cheatsheets/KnowledgeShell";
import { KnowledgePreferencesProvider } from "@/components/Cheatsheets/useKnowledgePreferences";

export default function CheatsheetsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <KnowledgePreferencesProvider>
      <KnowledgeShell>{children}</KnowledgeShell>
    </KnowledgePreferencesProvider>
  );
}
