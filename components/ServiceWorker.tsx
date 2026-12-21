"use client";

import { useEffect, useState } from "react";

// Set when the user presses "Reload": only then may a controller change reload
// the page. (The very first install also changes the controller, via
// clients.claim(), and must not reload a page the user is working in.)
let userAskedForUpdate = false;

/**
 * Registers /sw.js in production so Hue Hunt works offline. When a new version
 * has downloaded, offers a reload instead of swapping files under an open page.
 */
export default function ServiceWorker() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let reg: ServiceWorkerRegistration | undefined;

    const watch = (r: ServiceWorkerRegistration) => {
      // Only an update (there is already a controller) is worth announcing.
      if (r.waiting && navigator.serviceWorker.controller) setWaiting(r.waiting);
      r.addEventListener("updatefound", () => {
        const next = r.installing;
        next?.addEventListener("statechange", () => {
          if (next.state === "installed" && navigator.serviceWorker.controller) setWaiting(next);
        });
      });
    };

    const register = () =>
      navigator.serviceWorker
        .register("/sw.js")
        .then((r) => {
          reg = r;
          watch(r);
        })
        .catch(() => {
          /* offline support is an extra; the app works without it */
        });

    // The new worker took over (after "Reload"): load the new version.
    let reloading = false;
    const onChange = () => {
      if (reloading || !userAskedForUpdate) return;
      reloading = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onChange);

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    // Check for a new version when the app comes back to the foreground.
    const onVisible = () => document.visibilityState === "visible" && reg?.update().catch(() => {});
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onChange);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (!waiting) return null;
  return (
    <div role="status" className="fixed inset-x-0 bottom-[max(24px,env(safe-area-inset-bottom))] z-30 flex justify-center px-4">
      <p className="toast flex items-center gap-3 rounded-[10px] border border-line bg-panel py-2 pr-2 pl-4 text-[14px] font-medium text-white">
        A new version of Hue Hunt is ready.
        <button
          type="button"
          onClick={() => {
            userAskedForUpdate = true;
            waiting.postMessage("SKIP_WAITING");
          }}
          className="btn-press min-h-11 rounded-[10px] bg-gold px-4 text-[14px] font-semibold text-ink hover:bg-gold-hover"
        >
          Reload
        </button>
      </p>
    </div>
  );
}
