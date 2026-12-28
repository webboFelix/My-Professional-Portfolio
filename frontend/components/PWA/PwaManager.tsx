"use client";

import { useEffect, useRef, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function PwaManager() {
  const installPrompt = useRef<BeforeInstallPromptEvent | null>(null);
  const registration = useRef<ServiceWorkerRegistration | null>(null);
  const refreshAfterUpdate = useRef(false);
  const [installed, setInstalled] = useState<boolean | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [installPanelOpen, setInstallPanelOpen] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    setInstalled(isStandalone());
    setOffline(!navigator.onLine);

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      if (isStandalone()) return;
      installPrompt.current = event as BeforeInstallPromptEvent;
    };

    const handleInstalled = () => {
      installPrompt.current = null;
      setGuideOpen(false);
      setInstallPanelOpen(false);
      setInstalled(true);
    };

    const handleOnline = () => setOffline(false);
    const handleOffline = () => setOffline(true);

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    if ("serviceWorker" in navigator) {
      let disposed = false;
      let reloading = false;
      let activeRegistration: ServiceWorkerRegistration | null = null;
      let updateFoundListener: (() => void) | null = null;

      const handleControllerChange = () => {
        if (refreshAfterUpdate.current && !reloading) {
          reloading = true;
          window.location.reload();
        }
      };

      navigator.serviceWorker.addEventListener(
        "controllerchange",
        handleControllerChange,
      );

      void navigator.serviceWorker
        .register("/service-worker.js", { scope: "/" })
        .then((serviceWorkerRegistration) => {
          if (disposed) return;
          registration.current = serviceWorkerRegistration;
          activeRegistration = serviceWorkerRegistration;

          const checkForWaitingWorker = () => {
            if (
              serviceWorkerRegistration.waiting &&
              navigator.serviceWorker.controller
            ) {
              setUpdateAvailable(true);
            }
          };

          updateFoundListener = () => {
            const installingWorker = serviceWorkerRegistration.installing;
            if (!installingWorker) return;

            installingWorker.addEventListener("statechange", () => {
              if (
                installingWorker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                setUpdateAvailable(true);
              }
            });
          };

          checkForWaitingWorker();
          serviceWorkerRegistration.addEventListener(
            "updatefound",
            updateFoundListener,
          );
          void serviceWorkerRegistration.update().catch((error: unknown) => {
            console.error("Unable to check for a portfolio update.", error);
          });
        })
        .catch((error: unknown) => {
          console.error("Unable to register the portfolio service worker.", error);
        });

      return () => {
        disposed = true;
        if (activeRegistration && updateFoundListener) {
          activeRegistration.removeEventListener(
            "updatefound",
            updateFoundListener,
          );
        }
        navigator.serviceWorker.removeEventListener(
          "controllerchange",
          handleControllerChange,
        );
        window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
        window.removeEventListener("appinstalled", handleInstalled);
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      };
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleInstall = async () => {
    const prompt = installPrompt.current;
    if (!prompt) {
      setGuideOpen(true);
      return;
    }

    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch (error) {
      console.error("Unable to open the browser installation prompt.", error);
    } finally {
      installPrompt.current = null;
    }
  };

  const handleUpdate = () => {
    const waitingWorker = registration.current?.waiting;
    if (!waitingWorker) {
      setUpdateAvailable(false);
      return;
    }

    refreshAfterUpdate.current = true;
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
  };

  const showInstallActions = installed === false;
  const isAndroid =
    typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
  const isWindows =
    typeof navigator !== "undefined" &&
    (/Windows/i.test(navigator.userAgent) || /Win/i.test(navigator.platform));
  const isEdge =
    typeof navigator !== "undefined" && /Edg/i.test(navigator.userAgent);
  const installLabel = isAndroid
    ? "Install Android app"
    : isWindows
      ? "Install desktop app"
      : "Install app";

  if (
    installed === null ||
    (!showInstallActions && !updateAvailable && !offline)
  ) {
    return null;
  }

  return (
    <aside
      className="relative z-10 mx-auto flex w-full max-w-[1480px] flex-col items-end gap-3 px-4 py-3 lg:px-7"
      aria-label="App status and installation"
    >
      {offline && (
        <div
          className="w-[min(22rem,calc(100vw-2rem))] rounded border border-amber-400/50 bg-[#10151b] p-3 text-sm text-amber-200 shadow-xl"
          role="status"
          aria-live="polite"
        >
          You are offline. Live portfolio content is unavailable until you
          reconnect.
        </div>
      )}

      {updateAvailable && (
        <div
          className="w-[min(22rem,calc(100vw-2rem))] rounded border border-cyber-green/50 bg-[#10151b] p-3 text-sm text-gray-200 shadow-xl"
          role="status"
          aria-live="polite"
        >
          <p>A new version of the portfolio is ready.</p>
          <button
            type="button"
            onClick={handleUpdate}
            className="mt-2 rounded border border-cyber-green px-3 py-1.5 text-cyber-green hover:bg-cyber-green/10"
          >
            Refresh to update
          </button>
        </div>
      )}

      {showInstallActions && !installPanelOpen && (
        <button
          type="button"
          onClick={() => setInstallPanelOpen(true)}
          className="rounded border border-cyber-green/50 bg-[#10151b] px-3 py-2 font-mono text-xs text-cyber-green shadow-lg transition-colors hover:bg-cyber-green/10"
          aria-expanded={false}
        >
          Install app <span aria-hidden="true">＋</span>
        </button>
      )}

      {showInstallActions && installPanelOpen && (
        <div className="w-[min(22rem,calc(100vw-2rem))] rounded border border-cyber-green/40 bg-[#10151b] p-3 text-sm text-gray-200 shadow-xl">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="font-semibold text-cyber-green">
              {isAndroid ? "Install the Android app" : isWindows ? "Install the desktop app" : "Install My Portfolio"}
            </p>
            <button
              type="button"
              onClick={() => {
                setInstallPanelOpen(false);
                setGuideOpen(false);
              }}
              className="rounded px-2 py-1 text-gray-400 hover:bg-white/10 hover:text-white"
              aria-label="Close install options"
            >
              ×
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleInstall}
              className="rounded bg-cyber-green px-3 py-1.5 font-semibold text-black hover:bg-cyan-300"
            >
              {installLabel}
            </button>
            <button
              type="button"
              onClick={() => setGuideOpen((open) => !open)}
              className="rounded border border-cyber-green px-3 py-1.5 text-cyber-green hover:bg-cyber-green/10"
              aria-expanded={guideOpen}
            >
              {guideOpen ? "Close install guide" : "How to install"}
            </button>
          </div>

          {guideOpen && (
            <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
              {isAndroid ? (
                <p>
                  In Chrome, open the menu (⋮) and choose{" "}
                  <strong>Install app</strong> or{" "}
                  <strong>Add to Home screen</strong>.
                </p>
              ) : isEdge ? (
                <p>
                  In Edge, open <strong>Settings and more</strong> (⋯), then
                  choose <strong>Apps → Install this site as an app</strong>.
                </p>
              ) : isWindows ? (
                <p>
                  In Chrome or Edge, use the install icon in the address bar,
                  or open the browser menu and choose <strong>Install app</strong>.
                </p>
              ) : (
                <p>
                  In a supported desktop browser, use the install icon in the
                  address bar, or open the browser menu and choose{" "}
                  <strong>Install app</strong> /{" "}
                  <strong>Install this site as an app</strong>.
                </p>
              )}
              <p className="text-xs text-gray-400">
                Installation is available over HTTPS (or localhost). This
                installs the website as a PWA, not as a separate .exe or .apk
                download.
              </p>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
