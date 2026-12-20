import type { Metadata } from "next";
import { RegisterFlow } from "@/components/auth/RegisterFlow";

export const metadata: Metadata = { title: "Registrace – Social Bridge" };

export default function Page() {
  return <RegisterFlow />;
}
