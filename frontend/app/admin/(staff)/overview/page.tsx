import type { Metadata } from "next";
import StaffOverview from "./StaffOverview";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage() {
  return <StaffOverview />;
}
