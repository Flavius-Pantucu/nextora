import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { captcha } from "better-auth/plugins";
import { db } from "@/db";
import { sendEmail } from "@/lib/email";
import { account, session, user, verification } from "@/db/schema";

/**
 * Auth.
 *
 * Email and password only. This is a single-person workbench (see PRODUCT.md),
 * so there is no sign-up funnel to optimise and no OAuth provider to configure
 * — an account exists so a CV can follow its owner between browsers, not so
 * the app can have users. Add a provider under `socialProviders` when that
 * changes; nothing else here has to move.
 */
export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg",
        schema: { user, session, account, verification },
    }),

    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",

    emailAndPassword: {
        enabled: true,
        // An unverified address must not lock the owner out of their own CVs.
        requireEmailVerification: false,
        minPasswordLength: 10,
        resetPasswordTokenExpiresIn: 60 * 60, // 1 hour
        // The usual reason to reset is that the old password leaked.
        revokeSessionsOnPasswordReset: true,
        sendResetPassword: async ({ user, url }) => {
            // Not awaited: the response time must not reveal whether the address exists.
            void sendEmail({
                to: user.email,
                subject: "Reset your Nextora password",
                text: `Open this link within the hour to choose a new password for your Nextora account:\n\n${url}\n\nIf you did not ask for this, ignore this email. Your password stays as it is.\n`,
            });
        },
    },

    // CVs, settings, sessions and the password go with the user row, by cascade.
    user: { deleteUser: { enabled: true } },

    // Hashed, so a leaked table or backup does not hold usable reset links.
    verification: { storeIdentifier: "hashed" },

    rateLimit: {
        customRules: {
            "/request-password-reset": { window: 60 * 15, max: 5 },
            "/reset-password": { window: 60 * 15, max: 5 },
            // Checks a password, so it must not be open to guessing.
            "/delete-user": { window: 60 * 15, max: 5 },
        },
    },

    session: {
        expiresIn: 60 * 60 * 24 * 30, // 30 days
        updateAge: 60 * 60 * 24, // refresh the cookie at most once a day
        cookieCache: {
            enabled: true,
            maxAge: 5 * 60,
        },
    },

    advanced: {
        // Same-origin app and API: nothing needs to read the cookie from JS.
        useSecureCookies: process.env.NODE_ENV === "production",
        // Rate limits are per client IP. Behind the Cloudflare Tunnel that is
        // cf-connecting-ip, named by TRUSTED_IP_HEADER. Set it only where a proxy
        // overwrites the header, or clients can forge it.
        ipAddress: {
            ipAddressHeaders: [process.env.TRUSTED_IP_HEADER, "x-forwarded-for"].filter((name) => name !== undefined),
        },
    },

    // Must be last: lets server actions and route handlers set cookies.
    plugins: [
        // Bot check on the two endpoints a stranger can use to make us store or
        // send something. Off until the key is set (local dev).
        ...(process.env.TURNSTILE_SECRET_KEY
            ? [
                  captcha({
                      provider: "cloudflare-turnstile",
                      secretKey: process.env.TURNSTILE_SECRET_KEY,
                      endpoints: ["/sign-up/email", "/request-password-reset"],
                  }),
              ]
            : []),
        nextCookies(),
    ],
});

export type Session = typeof auth.$Infer.Session;
