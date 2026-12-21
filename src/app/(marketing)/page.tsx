import type { Metadata } from "next";
import { Hero } from "@/components/marketing/home/Hero";
import { HowItWorks, Networks } from "@/components/marketing/home/HowItWorks";
import { Faq, FinalCta, ForWhom, Pricing, Results } from "@/components/marketing/home/Sections";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteNav } from "@/components/marketing/SiteNav";

export const metadata: Metadata = {
  title: "Social Bridge – plánování a analytika sociálních sítí",
  description:
    "Naplánuj obsah pro sociální sítě, schval ho s týmem a zjisti, kdy má největší smysl publikovat.",
};

export default function HomePage() {
  return (
    <>
      <span id="top" />
      <SiteNav />
      <main>
        <Hero />
        <Networks />
        <HowItWorks />
        <Results />
        <ForWhom />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
