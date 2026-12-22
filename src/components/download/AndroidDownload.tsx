"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Download, Share, ShieldCheck, Smartphone, X } from "lucide-react";
import { ANDROID_RELEASE } from "@/lib/release";

type Os = "android" | "ios" | "other";

/**
 * Android APK download card for the landing page.
 *
 * Android visitors get the APK as the primary action. iOS and desktop visitors
 * get the same file as a secondary link plus an "Add to Home Screen" note.
 */
export function AndroidDownload() {
  const [os, setOs] = useState<Os | null>(null);
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<string>(ANDROID_RELEASE.fallbackSize);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const ua = navigator.userAgent;
    if (/android/i.test(ua)) setOs("android");
    else if (/iphone|ipad|ipod/i.test(ua)) setOs("ios");
    else setOs("other");
  }, []);

  // Read the real file size from the server instead of hardcoding it.
  useEffect(() => {
    let alive = true;
    fetch(ANDROID_RELEASE.apkPath, { method: "HEAD" })
      .then((res) => {
        const length = Number(res.headers.get("content-length"));
        if (!alive || !Number.isFinite(length) || length <= 0) return;
        setSize(formatBytes(length));
      })
      .catch(() => {
        // Keep the placeholder. The size is decoration, not required to install.
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const isAndroid = os === "android";

  return (
    <section className="dl-card" aria-labelledby="dl-title">
      <p className="auth-eyebrow">
        <span className="auth-eyebrow-dot" aria-hidden="true" />
        Android app
      </p>
      <h2 id="dl-title" className="dl-title">
        {isAndroid ? "Install De`System on this phone." : "Take De`System with you."}
      </h2>
      <p className="dl-copy">
        {isAndroid
          ? "Download the APK, then follow three short steps. No store account needed."
          : os === "ios"
            ? "The APK is for Android. On iPhone, use Safari's Share menu to add De`System to your home screen."
            : "The APK is for Android phones. On desktop, keep using the web app — or scan the file on your phone."}
      </p>

      <div className="dl-actions">
        <button
          type="button"
          className={isAndroid ? "dl-button dl-button--primary" : "dl-button"}
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          data-device={os ?? "unknown"}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download for Android (APK)
        </button>
        <span className="dl-meta">
          <Smartphone className="h-3 w-3" aria-hidden="true" />
          v{ANDROID_RELEASE.version} · {size}
        </span>
      </div>

      {os === "ios" ? (
        <p className="dl-note">
          <Share className="h-3.5 w-3.5" aria-hidden="true" />
          Tap Share, then <strong>Add to Home Screen</strong> to install the web app.
        </p>
      ) : null}
      {os === "other" ? (
        <p className="dl-note">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Signed release build. The link stays on this page for your phone.
        </p>
      ) : null}

      {open ? (
        <div
          className="dl-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            ref={dialogRef}
            className="dl-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dl-modal-title"
          >
            <div className="dl-modal-head">
              <div>
                <p className="auth-eyebrow">
                  <span className="auth-eyebrow-dot" aria-hidden="true" />
                  Release {ANDROID_RELEASE.version}
                </p>
                <h3 id="dl-modal-title" className="dl-modal-title">
                  Install the APK
                </h3>
              </div>
              <button
                ref={closeRef}
                type="button"
                className="dl-close"
                onClick={() => setOpen(false)}
                aria-label="Close install guide"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="dl-facts">
              <div>
                <dt>Version</dt>
                <dd>{ANDROID_RELEASE.version}</dd>
              </div>
              <div>
                <dt>File size</dt>
                <dd>{size}</dd>
              </div>
              <div>
                <dt>Package</dt>
                <dd>network.system101.app</dd>
              </div>
            </dl>

            <ol className="dl-steps">
              <li>
                <span className="dl-step-num">1</span>
                <span>
                  <strong>Tap download.</strong> Your browser saves{" "}
                  <code>app-release.apk</code> and may warn that the file can harm
                  your device. Tap <strong>Download anyway</strong>.
                </span>
              </li>
              <li>
                <span className="dl-step-num">2</span>
                <span>
                  <strong>Allow this source.</strong> Open the file, then tap{" "}
                  <strong>Settings</strong> on the prompt and turn on{" "}
                  <strong>Install unknown apps</strong> for your browser or file
                  manager.
                </span>
              </li>
              <li>
                <span className="dl-step-num">3</span>
                <span>
                  <strong>Install and open.</strong> Tap <strong>Install</strong>,
                  wait for the check, then open De`System and sign in as usual.
                </span>
              </li>
            </ol>

            <div className="dl-modal-actions">
              <a
                className="dl-button dl-button--primary"
                href={ANDROID_RELEASE.apkPath}
                download="app-release.apk"
                onClick={() => setOpen(false)}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download APK ({ANDROID_RELEASE.version})
              </a>
              <p className="dl-fineprint">
                <Check className="h-3 w-3" aria-hidden="true" />
                Works on Android 7 and newer. Updates keep your sign-in.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function formatBytes(bytes: number) {
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
