"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { listCheatsheetDisciplines } from "@/lib/cheatsheets";
import { DisciplineWorkspace } from "./DisciplineWorkspace";

export function DashboardWorkspace() {
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void listCheatsheetDisciplines()
      .then((disciplines) => {
        if (!active) return;
        const featured =
          disciplines.find((discipline) => /cloud/i.test(discipline.title)) ??
          disciplines[0];
        setSlug(featured?.slug ?? "");
        if (!featured) setError("No published disciplines are available yet.");
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "The published knowledge catalog is unavailable.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="knowledge-loading-page" role="status">
        <LoaderCircle size={18} className="knowledge-loading-icon" />
        Loading the featured discipline...
      </div>
    );
  }
  if (error) {
    return (
      <div className="knowledge-empty-state" role="alert">
        <AlertTriangle size={23} />
        <h2>{slug ? "Dashboard data is unavailable" : "Knowledge catalog is empty"}</h2>
        <p>{error}</p>
      </div>
    );
  }
  return (
    <DisciplineWorkspace
      slug={slug}
      initialSectionId=""
      initialTechnology=""
    />
  );
}
