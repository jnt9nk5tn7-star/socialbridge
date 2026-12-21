import type { Metadata } from "next";
import { Tour } from "@/components/marketing/tour/Tour";

export const metadata: Metadata = { title: "Ukázka: Obsah – Social Bridge" };

export default function TourStepPage() {
  return <Tour index={1} />;
}
