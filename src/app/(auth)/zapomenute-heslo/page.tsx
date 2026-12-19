import type { Metadata } from "next";
import { ForgotPasswordFlow } from "@/components/auth/PasswordFlows";

export const metadata: Metadata = { title: "Zapomenuté heslo – Social Bridge" };

export default function Page() {
  return <ForgotPasswordFlow />;
}
