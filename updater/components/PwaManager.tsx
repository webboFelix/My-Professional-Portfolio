"use client";

import { useEffect, useRef, useState } from "react";
import { Download, WifiOff, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function PwaManager() {
  const installPrompt = useRef<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean | null>(null);
  const [offline, setOffline] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const [installError, setInstallError] = useState(false);

  useEffect(() => {
    const initializeTimer = window.setTimeout(() => {
      setInstalled(isStandalone());
      setOffline(!navigator.onLine);
    }, 0);

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      installPrompt.current = event as BeforeInstallPromptEvent;
    };
    const handleInstalled = () => {
      installPrompt.current = null;
      setInstalled(true);
      setInstallHelpOpen(false);
    };
    const handleOnline = () => setOffline(false);
    const handleOffline = () => setOffline(true);

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker
        .register("/service-worker.js", { scope: "/" })
        .catch((error: unknown) => {
          console.error("Unable to register updater offline support.", error);
        });
    }

    return () => {
      window.clearTimeout(initializeTimer);
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleInstall = async () => {
    const prompt = installPrompt.current;
    if (!prompt) {
      setInstallHelpOpen(true);
      return;
    }

    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch (error) {
      console.error("Unable to open the updater installation prompt.", error);
      setInstallError(true);
      setInstallHelpOpen(true);
    } finally {
      installPrompt.current = null;
    }
  };

  if (installed === null || (installed && !offline)) return null;

  return (
    <aside
      aria-label="Updater app status"
      className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-2"
    >
      {offline && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg border border-amber-400/30 bg-slate-950/95 px-3 py-2 text-xs text-amber-200 shadow-xl"
        >
          <WifiOff size={14} aria-hidden="true" />
          Offline. Management content needs a connection.
        </p>
      )}
      {!installed && (
        <button
          type="button"
          onClick={() => void handleInstall()}
          className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-slate-950/95 px-3 py-2 text-xs font-medium text-cyan-200 shadow-xl transition hover:border-cyan-300/60 hover:bg-slate-900"
        >
          <Download size={14} aria-hidden="true" />
          Install updater
        </button>
      )}
      {installHelpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="updater-install-help-title"
          className="w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-white/10 bg-slate-950 p-4 text-sm text-slate-200 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="updater-install-help-title" className="font-semibold">
              Install Portfolio Admin
            </h2>
            <button
              type="button"
              onClick={() => setInstallHelpOpen(false)}
              aria-label="Close install instructions"
              className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-400">
            Use your browser menu and choose “Install app” or “Add to Home
            Screen”. The updater still requires an internet connection to manage
            content.
          </p>
          {installError && (
            <p role="alert" className="mt-2 text-xs text-rose-300">
              The install prompt could not be opened. Use your browser menu to
              install this app.
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
