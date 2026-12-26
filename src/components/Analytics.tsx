"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";

/**
 * Google Analytics, loaded only after the visitor accepts: it sets cookies, and
 * EU visitors have to opt in first. The choice lives in localStorage.
 *
 * NEXT_PUBLIC_GA_ID is baked in at build time and set for production only.
 * Unset means no Analytics, no banner and no Cookies button.
 */
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const KEY = "nextora-analytics-consent";

type Choice = "granted" | "denied";
const listeners = new Set<() => void>();
// Used when storage is blocked, so the banner can still be dismissed.
let fallback: Choice | null = null;
/** The Cookies button brings the banner back to change an earlier choice. */
let reopened = false;

/** One string, because useSyncExternalStore compares snapshots by identity. */
function read(): `${Choice | "unset"}:${"open" | "closed"}` {
    let choice = fallback;
    try {
        const stored = localStorage.getItem(KEY);
        if (stored === "granted" || stored === "denied") choice = stored;
    } catch {
        // Blocked: the choice holds until the page is closed.
    }
    return `${choice ?? "unset"}:${reopened || !choice ? "open" : "closed"}`;
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
    };
}

const notify = () => listeners.forEach((listener) => listener());

function choose(next: Choice) {
    const withdrawn = next === "denied" && read().startsWith("granted");
    fallback = next;
    reopened = false;
    try {
        localStorage.setItem(KEY, next);
    } catch {
        // As above.
    }
    if (withdrawn) {
        // Stop the loaded script from writing its cookies again before the reload.
        (window as unknown as Record<string, boolean>)[`ga-disable-${GA_ID}`] = true;
        // A cookie is only removed by naming the domain it was set on, and
        // Analytics uses the parent domain where it can.
        const parent = location.hostname.split(".").slice(-2).join(".");
        for (const name of ["_ga", `_ga_${GA_ID?.replace(/^G-/, "")}`]) {
            for (const domain of ["", `; domain=${location.hostname}`, `; domain=${parent}`]) {
                document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
            }
        }
        location.reload();
    }
    notify();
}

export function Analytics() {
    // Nothing on the server: the choice is not known there.
    const state = useSyncExternalStore(subscribe, read, () => null);
    const pathname = usePathname();
    // The reset page carries a live token in its address, and Analytics reports
    // the full address.
    if (!GA_ID || !state || pathname === "/reset-password") return null;

    return (
        <>
            {state.startsWith("granted") && (
                <>
                    <Script id="ga-init">
                        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_ID}');`}
                    </Script>
                    <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} />
                </>
            )}
            {state.endsWith("open") && (
                // Clear of the foot switch on a small board and of the zoom bar on a wide one.
                <section
                    aria-label="Cookie consent"
                    className="leaf fixed inset-x-3 bottom-16 z-50 mx-auto max-w-lg border border-rule-strong p-4 text-[13px] leading-snug"
                >
                    <p>
                        Allow Google Analytics cookies, to show which pages people use? Your CV is never sent to Google. Nothing loads
                        unless you accept, and you can change this later under Cookies, below the sheet.{" "}
                        <Link href="/privacy" className="underline underline-offset-2">
                            Privacy policy
                        </Link>
                    </p>
                    <div className="mt-3 flex justify-end gap-2">
                        <button type="button" className="btn btn-sm" onClick={() => choose("denied")}>
                            Decline
                        </button>
                        <button type="button" className="btn btn-sm" onClick={() => choose("granted")}>
                            Accept
                        </button>
                    </div>
                </section>
            )}
        </>
    );
}

/** Withdrawing consent has to be as easy as giving it. */
export function CookiesButton() {
    if (!GA_ID) return null;
    return (
        <button
            type="button"
            className="rubric underline-offset-2 hover:underline"
            onClick={() => {
                reopened = true;
                notify();
            }}
        >
            Cookies
        </button>
    );
}
