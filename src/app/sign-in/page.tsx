import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { AuthForm } from "@/components/AuthForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "Sign in",
    description: "Sign in to Nextora, or create an account, to open your CV workbench.",
};

/**
 * Signed out there is no settings row to read the theme from, so the gate keeps
 * its own choice in localStorage and defaults to dark. Applied before the form
 * is parsed so the first paint is already the right board.
 */
const THEME_SCRIPT = `try{document.documentElement.classList.toggle("dark",localStorage.getItem("nextora-gate-theme")!=="light")}catch(e){document.documentElement.classList.add("dark")}`;

export default async function SignInPage() {
    const session = await auth.api.getSession({ headers: await headers() });
    if (session?.user) redirect("/");
    return (
        <>
            <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
            <AuthForm />
        </>
    );
}
