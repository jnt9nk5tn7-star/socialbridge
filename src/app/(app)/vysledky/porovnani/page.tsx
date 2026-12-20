import { CompareView } from "@/components/results/CompareView";
import { demoCompare } from "@/lib/demo-results";

/** "21 / Porovnání obsahu" */
export default function ComparePage() {
  return <CompareView posts={demoCompare.posts} subtitle={demoCompare.subtitle} next={demoCompare.next} />;
}
