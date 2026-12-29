"use client";

import { createContext, useContext, useRef, useState } from "react";
import { LogOut, User } from "lucide-react";
import { deleteUser, signOut } from "@/lib/auth-client";
import { storage } from "@/lib/storage";

export interface Account {
    name: string;
    email: string;
}

const AccountContext = createContext<Account | null>(null);

export function AccountProvider({ account, children }: { account: Account | null; children: React.ReactNode }) {
    return <AccountContext.Provider value={account}>{children}</AccountContext.Provider>;
}

export const useAccount = () => useContext(AccountContext);

/**
 * Who is signed in and the way out, or the way in when nobody is. It sits at the end of the rail's action
 * cluster because signing out is the one action that is not about the CV.
 */
export function AccountMenu() {
    const account = useAccount();
    const [busy, setBusy] = useState(false);

    if (!account) {
        // A full load, like the sign-in form's own: both pages are built from the session.
        return (
            <a href="/sign-in" className="btn shrink-0" aria-label="Sign in" title="Sign in to save your CVs to an account (Ctrl+S)">
                <User size={13} strokeWidth={1.9} />
                <span className="hidden sm:inline">Sign in</span>
            </a>
        );
    }

    const leave = async () => {
        setBusy(true);
        // Anything a debounce is still holding belongs to this account, so it
        // has to reach Postgres before the session that can write it is gone.
        try {
            await storage.flush?.();
        } catch {
            /* a failed write must not trap the user in the session */
        }
        await signOut();
        window.location.href = "/";
    };

    return (
        <span className="flex shrink-0 items-center gap-1.5">
            <AccountDialog account={account} />
            <button type="button" className="btn btn-icon" onClick={() => void leave()} disabled={busy} title={`Sign out (${account.email})`}>
                <LogOut size={14} strokeWidth={1.9} />
            </button>
        </span>
    );
}

/** The account behind the name, and the one thing to do to it: delete it. */
function AccountDialog({ account }: { account: Account }) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const remove = async (event: React.FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        const result = await deleteUser({ password }).catch(() => ({ error: { message: undefined } }));
        if (result.error) {
            setError(result.error.message ?? "Your account could not be deleted. Try again.");
            setBusy(false);
            return;
        }
        window.location.href = "/";
    };

    return (
        <>
            <button
                type="button"
                className="btn btn-icon border-rule-strong text-ink xl:w-auto xl:gap-1.5 xl:px-2"
                onClick={() => dialogRef.current?.showModal()}
                title={`Account (${account.email})`}
                aria-label="Account"
            >
                <User size={13} strokeWidth={1.9} />
                <span className="hidden max-w-[9rem] truncate xl:inline">{account.name || account.email}</span>
            </button>

            <dialog
                ref={dialogRef}
                aria-labelledby="account-title"
                className="leaf m-auto w-[min(24rem,calc(100vw-24px))] border border-rule-strong p-5 text-[13px] leading-snug text-ink backdrop:bg-black/50"
                onClose={() => {
                    setPassword("");
                    setError(null);
                }}
            >
                <h2 id="account-title" className="head text-[15px]">
                    Account
                </h2>
                <p className="mt-1 break-words text-ink-2">{account.email}</p>

                <form className="mt-4 flex flex-col gap-3 border-t border-rule pt-4" onSubmit={remove}>
                    <p>
                        Deleting your account removes it and every CV saved in it. This cannot be undone. To keep a copy, use Download JSON
                        first.
                    </p>
                    <label className="block">
                        <span className="rubric block">Password</span>
                        <input
                            className="field mt-1 w-full"
                            type="password"
                            required
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            autoComplete="current-password"
                        />
                    </label>
                    {error && (
                        <p role="alert" className="errata">
                            {error}
                        </p>
                    )}
                    <div className="flex justify-end gap-2">
                        <button type="button" className="btn btn-sm" onClick={() => dialogRef.current?.close()}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-sm" style={{ borderColor: "var(--errata)", color: "var(--errata)" }} disabled={busy}>
                            {busy ? "Deleting…" : "Delete my account"}
                        </button>
                    </div>
                </form>
            </dialog>
        </>
    );
}
