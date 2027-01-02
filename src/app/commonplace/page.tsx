import type { Metadata } from "next";
import { CommonplaceView } from "@/components/commonplace-view";

export const metadata: Metadata = {
  title: "Commonplace book",
  description: "Every line and note kept on the shelf, in one place, with a few to revisit today.",
};

export default function CommonplacePage() {
  return <CommonplaceView />;
}
