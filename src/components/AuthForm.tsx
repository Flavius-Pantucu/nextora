"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { requestPasswordReset, resetPassword, signIn, signUp } from "@/lib/auth-client";
import { useTurnstile } from "@/components/Turnstile";

type Mode = "sign-in" | "sign-up" | "forgot" | "reset";

const COPY: Record<Mode, { title: string; submit: string }> = {
    "sign-in": { title: "SIGN IN", submit: "Sign in" },
    "sign-up": { title: "NEW ACCOUNT", submit: "Create account" },
    forgot: { title: "FORGOT PASSWORD", submit: "Email me a reset link" },
    reset: { title: "NEW PASSWORD", submit: "Set new password" },
};

const MIN_PASSWORD = 10;

/**
 * Signed out there is no settings row to read the theme from, so the gate keeps
 * its own choice in localStorage and defaults to dark. Applied before the form
 * is parsed so the first paint is already the right board.
 */
const THEME_SCRIPT = `try{document.documentElement.classList.toggle("dark",localStorage.getItem("nextora-gate-theme")!=="light")}catch(e){document.documentElement.classList.add("dark")}`;

/**
 * The gate.
 *
 * One card on the board, in the same voice as the rail: rubric labels, a mono
 * readout, one chrome-yellow commit. Sign in and sign up are one form with one
 * extra field, because they are the same act — this is a workbench with an
 * owner, not a product with a funnel. Resetting a password is the same card with
 * a field fewer. `resetToken` is what the emailed link carried: null if the link
 * was no longer good, undefined on the ordinary sign-in page.
 */
export function AuthForm({ resetToken }: { resetToken?: string | null }) {
    const [mode, setMode] = useState<Mode>(resetToken ? "reset" : resetToken === null ? "forgot" : "sign-in");
    const [notice, setNotice] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(
        resetToken === null ? "That reset link has expired or was already used. Ask for a new one." : null,
    );
    const [busy, setBusy] = useState(false);
    // The page's inline script has already set the class; mirror it.
    const [dark, setDark] = useState(true);
    useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);

    // Only the two forms a stranger can use to create or send something.
    const turnstile = useTurnstile();
    const botCheck = mode === "sign-up" || mode === "forgot";

    const newPassword = mode === "sign-up" || mode === "reset";

    const toggleTheme = () => {
        const next = !dark;
        setDark(next);
        document.documentElement.classList.toggle("dark", next);
        try {
            localStorage.setItem("nextora-gate-theme", next ? "dark" : "light");
        } catch {
            // Private mode: the choice lasts for this page only.
        }
    };

    const turnTo = (next: Mode) => {
        setMode(next);
        setPassword("");
        turnstile.reset();
        setError(null);
        setNotice(null);
    };

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError(null);
        setNotice(null);

        if (newPassword && password.length < MIN_PASSWORD) {
            setError(`A password needs at least ${MIN_PASSWORD} characters.`);
            return;
        }

        setBusy(true);
        const result =
            mode === "sign-in"
                ? await signIn.email({ email, password })
                : mode === "forgot"
                  ? await requestPasswordReset({ email, redirectTo: "/reset-password", fetchOptions: { headers: turnstile.headers } })
                  : mode === "reset"
                    ? await resetPassword({ newPassword: password, token: resetToken ?? "" })
                    : await signUp.email({
                            email,
                            password,
                            name: name.trim() || email.split("@")[0],
                            fetchOptions: { headers: turnstile.headers },
                        });

        // A token works once, whatever the answer was.
        if (botCheck) turnstile.reset();

        if (result.error) {
            setError(result.error.message ?? "That did not work. Check the address and password.");
            setBusy(false);
            return;
        }

        if (mode === "forgot" || mode === "reset") {
            setBusy(false);
            if (mode === "reset") {
                // The token is spent; take it out of the address bar.
                window.history.replaceState(null, "", "/sign-in");
                turnTo("sign-in");
                setNotice("Password changed. Sign in with the new one.");
            } else {
                // Same answer whether or not the address has an account.
                setNotice("If that address has an account, a reset link is on its way. It works for one hour.");
            }
            return;
        }

        // A full load, not a router push: the board is server-rendered from the
        // session, and it has to be built with the new one.
        window.location.href = "/";
    };

    return (
        <main className="board app-shell flex items-center justify-center px-4 py-10">
            <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
            <div className="leaf w-full max-w-[24rem] border border-rule-strong">
                <header className="flex items-start justify-between gap-3 border-b border-rule px-5 py-4">
                    <div>
                        <div className="head text-[19px] tracking-[0.16em]">NEXTORA</div>
                        <div className="rubric mt-1">CURRICULUM VITAE · {COPY[mode].title}</div>
                    </div>
                    <button
                        type="button"
                        className="btn btn-icon"
                        onClick={toggleTheme}
                        title={dark ? "Light board" : "Dark board"}
                        aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
                    >
                        {dark ? <Sun size={14} strokeWidth={1.9} /> : <Moon size={14} strokeWidth={1.9} />}
                    </button>
                </header>

                <form className="flex flex-col gap-3 px-5 py-4" onSubmit={submit}>
                    {mode === "sign-up" && (
                        <label className="block">
                            <span className="rubric block">Name</span>
                            <input
                                className="field mt-1 w-full"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                autoComplete="name"
                                placeholder="Optional"
                            />
                        </label>
                    )}

                    {mode !== "reset" && (
                        <label className="block">
                            <span className="rubric block">Email</span>
                            <input
                                className="field mt-1 w-full"
                                type="email"
                                required
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                autoComplete="email"
                                autoFocus
                            />
                        </label>
                    )}

                    {mode !== "forgot" && (
                        <label className="block">
                            <span className="rubric block">{mode === "reset" ? "New password" : "Password"}</span>
                            <input
                                className="field mt-1 w-full"
                                type="password"
                                required
                                minLength={newPassword ? MIN_PASSWORD : undefined}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                autoComplete={newPassword ? "new-password" : "current-password"}
                            />
                            {newPassword && <span className="rubric mt-1 block">AT LEAST {MIN_PASSWORD} CHARACTERS</span>}
                        </label>
                    )}

                    {botCheck && turnstile.widget}

                    {notice && (
                        <p role="status" className="text-[13px] leading-snug text-ink-2">
                            {notice}
                        </p>
                    )}

                    {error && (
                        <p role="alert" className="errata">
                            {error}
                        </p>
                    )}

                    <button type="submit" className="btn btn-commit mt-1 w-full justify-center" disabled={busy || (botCheck && !turnstile.ready)}>
                        {busy ? "Working…" : COPY[mode].submit}
                    </button>
                </form>

                <footer className="flex flex-col items-start gap-2 border-t border-rule px-5 py-3">
                    <button
                        type="button"
                        className="rubric underline-offset-2 hover:underline"
                        onClick={() => turnTo(mode === "sign-in" ? "sign-up" : "sign-in")}
                    >
                        {mode === "sign-in" ? "NO ACCOUNT YET — CREATE ONE" : "ALREADY HAVE AN ACCOUNT — SIGN IN"}
                    </button>
                    {mode === "sign-in" && (
                        <button type="button" className="rubric underline-offset-2 hover:underline" onClick={() => turnTo("forgot")}>
                            FORGOT YOUR PASSWORD — RESET IT
                        </button>
                    )}
                    <a href="/" className="rubric underline-offset-2 hover:underline">
                        BACK TO THE BOARD WITHOUT SAVING
                    </a>
                    <a href="/privacy" className="rubric underline-offset-2 hover:underline">
                        PRIVACY POLICY
                    </a>
                </footer>
            </div>
        </main>
    );
}
