"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { GateAmbientBackground } from "@/components/Gate/GateAmbientBackground";
import { GateHUD } from "@/components/Gate/GateHUD";
import { OperativeGate } from "@/components/Gate/OperativeGate";
import { getAccessMode } from "@/lib/access";
import { sanitizeReturnTo } from "@/lib/returnTo.mjs";

export default function GatePage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const router = useRouter();
  const requestedReturnTo = searchParams?.returnTo;
  const returnTo =
    sanitizeReturnTo(
      typeof requestedReturnTo === "string" ? requestedReturnTo : null,
    ) || "/home";

  useEffect(() => {
    if (getAccessMode()) router.replace(returnTo);
  }, [router, returnTo]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0a0a0c]">
      <GateAmbientBackground />
      <GateHUD />
      <div className="relative z-10">
        <OperativeGate returnTo={returnTo} />
      </div>
    </div>
  );
}
