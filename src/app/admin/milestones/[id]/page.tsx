import milestones from "@/data/milestones.json";
import MilestoneDetailClient from "./MilestoneDetailClient";

export function generateStaticParams() {
  return milestones.map((m) => ({ id: m.id }));
}

export default function Page() {
  return <MilestoneDetailClient />;
}
