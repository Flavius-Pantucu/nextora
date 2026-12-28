import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
    title: "Privacy",
    description: "What Nextora stores about you, where, and who else handles it.",
};

const SECTIONS: Array<{ title: string; body: React.ReactNode }> = [
    {
        title: "Without an account",
        body: "Your CVs stay in this browser and are not sent to us. Clearing the browser's site data deletes them.",
    },
    {
        title: "With an account",
        body: "We store your name, email address, hashed password, settings and the CVs you save, including any photo you add. For each sign-in we also store the IP address and browser, to keep your account secure. A cookie keeps you signed in. You can delete a CV at any time, or your whole account under Account on the board. Both are removed from our database at once; copies remain in our backups, stored with Cloudflare, for up to 30 days.",
    },
    {
        title: "Services we use",
        body: "Resend delivers password-reset emails. Traffic to this site passes through Cloudflare, which also checks the sign-up and password-reset forms for bots (Turnstile). Errors in the app are reported to our own server, with the page address and browser details. We do not sell your data.",
    },
    {
        title: "Analytics",
        body: (
            <>
                If you accept analytics cookies, Google Analytics counts page views and shows us how the site is used. It sets cookies (
                <code>_ga</code>, <code>_ga_*</code>) and receives your IP address, browser details and the pages you visit, but not your
                CV. Google processes this data under its{" "}
                <a href="https://policies.google.com/privacy" className="underline underline-offset-2">
                    own privacy policy
                </a>
                . Nothing is loaded if you decline or have not chosen yet. &ldquo;Cookies&rdquo; below the CV sheet changes your choice at
                any time, and declining there removes the cookies.
            </>
        ),
    },
];

export default function PrivacyPage() {
    return (
        <main className="board app-shell overflow-y-auto px-4 py-10">
            {/* Room at the foot, so the consent banner never covers the last lines. */}
            <article className="leaf mx-auto mb-40 max-w-2xl border border-rule-strong px-5 py-6 text-[15px] leading-relaxed sm:px-8">
                <h1 className="head text-2xl">Privacy</h1>
                {SECTIONS.map(({ title, body }) => (
                    <section key={title} className="mt-6">
                        <h2 className="head text-[15px]">{title}</h2>
                        <p className="mt-1.5">{body}</p>
                    </section>
                ))}
                <Link href="/" className="btn mt-8">
                    Back to the board
                </Link>
            </article>
        </main>
    );
}
