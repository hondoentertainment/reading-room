import type { Metadata } from "next";
import { Suspense } from "react";
import { AddReadingForm } from "@/components/add-reading-form";

export const metadata: Metadata = {
  title: "Add a reading",
  description: "Add a title, author, and link to Kyle's Reading Room.",
};

export default function AddPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-hidden="true" />}>
      <AddReadingForm />
    </Suspense>
  );
}
