"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const preferenceKey = "ddd-analytics-consent-v2";
const containerId = "GTM-MN7FBJLL";
const measurementId = "G-5QV8QME0JT";
const disableKey = `ga-disable-${measurementId}` as const;
type Preference = "accepted" | "declined";
type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  [disableKey]?: boolean;
};

export function Analytics() {
  const pathname = usePathname();
  const [preference, setPreference] = useState<Preference | "unset" | null>(
    null,
  );
  const [storageError, setStorageError] = useState(false);
  const started = useRef(false);
  const [tagReady, setTagReady] = useState(false);
  const previousPage = useRef<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(preferenceKey);
        setPreference(
          saved === "accepted" || saved === "declined" ? saved : "unset",
        );
      } catch {
        setPreference("declined");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (preference !== "accepted" || started.current) return;
    started.current = true;
    const analytics = window as AnalyticsWindow;
    const layer = (analytics.dataLayer ??= []);
    analytics[disableKey] = false;

    // Google reads commands from the data layer as arguments objects.
    function pushCommand() {
      // eslint-disable-next-line prefer-rest-params -- Google needs an arguments object.
      layer.push(arguments);
    }
    Reflect.apply(pushCommand, undefined, [
      "consent",
      "default",
      {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      },
    ]);
    Reflect.apply(pushCommand, undefined, [
      "set",
      { allow_google_signals: false, allow_ad_personalization_signals: false },
    ]);
    layer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    queueMicrotask(() => setTagReady(true));
  }, [preference]);

  useEffect(() => {
    if (preference !== "accepted" || !tagReady || !pathname) return;
    const location = window.location.origin + pathname;
    if (previousPage.current === location) return;
    let referrer = previousPage.current;
    if (!referrer && document.referrer) {
      try {
        referrer = new URL(document.referrer).origin;
      } catch {
        referrer = null;
      }
    }
    (window as AnalyticsWindow).dataLayer?.push({
      event: "ddd_page_view",
      page_location: location,
      // Dynamic article metadata can stream in after the page heading.
      page_title:
        document.querySelector("main h1")?.textContent?.trim() ||
        document.title,
      page_referrer: referrer ?? "",
    });
    previousPage.current = location;
  }, [pathname, preference, tagReady]);

  function choose(value: Preference) {
    try {
      localStorage.setItem(preferenceKey, value);
    } catch {
      setStorageError(true);
      if (value === "declined") {
        (window as AnalyticsWindow)[disableKey] = true;
        setPreference(value);
      }
      return;
    }
    setPreference(value);
    if (value === "declined") {
      (window as AnalyticsWindow)[disableKey] = true;
      if (started.current) window.location.reload();
    }
  }

  return (
    <>
      {preference === "accepted" && tagReady && (
        <Script
          id="ddd-google-tag-manager"
          src={`https://www.googletagmanager.com/gtm.js?id=${containerId}`}
          strategy="afterInteractive"
        />
      )}
      {preference !== null &&
        (preference === "unset" || pathname === "/privacy") && (
          <aside
            className={`analytics-preferences ${preference === "unset" ? "analytics-banner" : ""}`}
            aria-label="Analytics preferences"
          >
            <strong>Analytics preferences</strong>
            <p>
              Allow Google Analytics to measure visits and help improve this
              site? <a href="/privacy">Privacy information</a>
            </p>
            <div>
              <button
                type="button"
                aria-pressed={preference === "accepted"}
                onClick={() => choose("accepted")}
              >
                Allow analytics
              </button>
              <button
                type="button"
                aria-pressed={preference === "declined"}
                onClick={() => choose("declined")}
              >
                Decline analytics
              </button>
            </div>
            {storageError && (
              <p role="status">Your browser couldn’t save this preference.</p>
            )}
          </aside>
        )}
    </>
  );
}
