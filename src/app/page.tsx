import type { Metadata } from "next";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { Workbench } from "@/components/Workbench";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "Workbench",
    description: "Edit your CV profiles, switch templates, and export a PDF that matches the preview.",
};

/** The board. Open to anyone; an account is only needed to save to it. */
export default async function Page() {
    const session = await auth.api.getSession({ headers: await headers() });
    const user = session?.user;
    return <Workbench account={user ? { name: user.name, email: user.email } : null} />;
}
