"use client";

import { useEffect, useState } from "react";
import App from "@/App";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AccountProvider, type Account } from "@/components/AccountMenu";
import { setStorageMode, storage } from "@/lib/storage";

/**
 * The shell around the board. `account` is null when signed out: the board works
 * the same, but the CVs stay in this browser until there is an account to save
 * them to. Its job is to pick that store before anything opens it.
 */
export function Workbench({ account }: { account: Account | null }) {
    // Set during render, not in an effect: a child's effects run before its
    // parent's, and App hydrates from an effect. By the time it does, the
    // adapter it reaches for has to already be the right one.
    useState(() => {
        setStorageMode(account ? "api" : "local");
        return null;
    });

    // A debounced save must not be lost to a closing tab.
    useEffect(() => {
        // On the way out there is nobody left to show a failure to.
        const flush = () => void storage.flush?.().catch(() => {});
        window.addEventListener("pagehide", flush);
        return () => {
            window.removeEventListener("pagehide", flush);
            flush();
        };
    }, []);

    return (
        <AccountProvider account={account}>
            <ErrorBoundary>
                <App />
            </ErrorBoundary>
        </AccountProvider>
    );
}
