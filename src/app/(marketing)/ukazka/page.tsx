import type { Metadata } from "next";
import { Tour } from "@/components/marketing/tour/Tour";

export const metadata: Metadata = { title: "Ukázka produktu – Social Bridge" };

export default function TourStartPage() {
  return <Tour index={0} />;
}
