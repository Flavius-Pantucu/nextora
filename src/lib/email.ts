import * as Sentry from "@sentry/nextjs";

/**
 * Sends one email through Resend's REST API. Without a key, development prints
 * it to the terminal, reset link and all; production reports an error instead,
 * because a live reset link must never land in a server log.
 *
 * Never throws: a failed send must not tell a visitor whether the address exists.
 */
export async function sendEmail(mail: { to: string; subject: string; text: string }): Promise<void> {
    try {
        const key = process.env.RESEND_API_KEY;
        if (!key) {
            if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY is not set");
            console.info(`[email] not sent, RESEND_API_KEY is unset\nto: ${mail.to}\n${mail.subject}\n\n${mail.text}`);
            return;
        }
        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
            body: JSON.stringify({ from: process.env.EMAIL_FROM, ...mail }),
            signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok) throw new Error(`Resend answered ${response.status}: ${await response.text()}`);
    } catch (error) {
        console.error("[email]", error);
        Sentry.captureException(error);
    }
}
