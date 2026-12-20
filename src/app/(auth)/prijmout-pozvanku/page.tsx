import type { Metadata } from "next";
import { AcceptInviteFlow } from "@/components/settings/AcceptInvite";

export const metadata: Metadata = { title: "Přijmout pozvánku – Social Bridge" };

/** Where the invitation e-mail leads: signs the invited person in, sets their password, opens the workspace. */
export default function Page() {
  return <AcceptInviteFlow />;
}
