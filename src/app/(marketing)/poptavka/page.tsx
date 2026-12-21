import type { Metadata } from "next";
import { SiteNav } from "@/components/marketing/SiteNav";
import { InquiryFlow } from "@/components/marketing/inquiry/InquiryFlow";

export const metadata: Metadata = {
  title: "Nezávazná poptávka – Social Bridge",
  description: "Nabídka ročního předplatného Social Bridge pro tvůj tým. Stačí odhad velikosti týmu a počtu profilů.",
};

export default function InquiryPage() {
  return (
    <>
      <SiteNav variant="inquiry" />
      <InquiryFlow />
    </>
  );
}
