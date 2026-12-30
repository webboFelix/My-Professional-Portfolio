"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { hasAccess } from "@/lib/access";
import { sanitizeReturnTo } from "@/lib/returnTo.mjs";

export function AccessGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!hasAccess()) {
      const returnTo = sanitizeReturnTo(
        `${window.location.pathname}${window.location.search}${window.location.hash}`,
      );
      router.replace(
        returnTo ? `/gate?returnTo=${encodeURIComponent(returnTo)}` : "/gate",
      );
      return;
    }
    setReady(true);
  }, [pathname, router]);

  if (!ready) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center font-mono text-cyber-green animate-pulse">
        AUTH_CHECK...
      </div>
    );
  }

  return <>{children}</>;
}
