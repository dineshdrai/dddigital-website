"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const preferenceKey = "ddd-analytics-consent";
const containerId = "GTM-KWHGNRP5";
const measurementId = "G-J93HV2JWFP";
type Preference = "accepted" | "declined";
type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  "ga-disable-G-J93HV2JWFP"?: boolean;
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
    if (preference !== "accepted" || !pathname) return;
    const analytics = window as AnalyticsWindow;
    const layer = (analytics.dataLayer ??= []);
    if (!started.current) {
      started.current = true;
      analytics["ga-disable-G-J93HV2JWFP"] = false;
      // Google expects consent commands as arguments objects.
      Reflect.apply(
        function () {

          // eslint-disable-next-line prefer-rest-params -- Google needs an arguments object.
          layer.push(arguments);
        },
        undefined,
        [
          "consent",
          "default",
          {
            analytics_storage: "granted",
            ad_storage: "denied",
            ad_user_data: "denied",
            ad_personalization: "denied",
          },
        ],
      );
      layer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      queueMicrotask(() => setTagReady(true));
    }
    const location = window.location.origin + pathname;
    if (previousPage.current === location) return;
    layer.push({
      event: "ddd_page_view",
      measurement_id: measurementId,
      page_location: location,
      page_title: document.title,
      page_referrer:
        previousPage.current ||
        (() => {
          try {
            return new URL(document.referrer).origin;
          } catch {
            return "";
          }
        })(),
    });
    previousPage.current = location;
  }, [pathname, preference]);

  function choose(value: Preference) {
    try {
      localStorage.setItem(preferenceKey, value);
    } catch {
      setStorageError(true);
      if (value === "declined") {
        (window as AnalyticsWindow)["ga-disable-G-J93HV2JWFP"] = true;
        setPreference(value);
      }
      return;
    }
    setPreference(value);
    if (value === "declined") {
      (window as AnalyticsWindow)["ga-disable-G-J93HV2JWFP"] = true;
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
