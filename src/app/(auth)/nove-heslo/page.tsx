import type { Metadata } from "next";
import { NewPasswordFlow } from "@/components/auth/PasswordFlows";

export const metadata: Metadata = { title: "Nové heslo – Social Bridge" };

export default function Page() {
  return <NewPasswordFlow />;
}
