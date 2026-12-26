import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = {
    title: "Reset password",
    description: "Choose a new password for your Nextora account.",
    // The address carries the reset token.
    referrer: "no-referrer",
    robots: { index: false },
};

/** Where the emailed link lands. An expired or used link arrives with no token. */
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
    const { token } = await searchParams;
    return <AuthForm resetToken={typeof token === "string" ? token : null} />;
}
