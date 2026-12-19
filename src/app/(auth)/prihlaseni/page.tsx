import type { Metadata } from "next";
import { LoginFlow } from "@/components/auth/LoginFlow";

export const metadata: Metadata = { title: "Přihlášení – Social Bridge" };

export default function Page() {
  return <LoginFlow />;
}
