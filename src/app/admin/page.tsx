import type { Metadata } from "next";
import { AdminStudio } from "@/components/admin-studio";
import { seedContent } from "@/lib/seed";
import "./studio.css";

export const metadata: Metadata = {
  title: "Content studio",
  robots: { index: false, follow: false },
};

// The studio loads live content after sign-in. Until then it only needs the
// brand and labels, so the starter colleges are not sent to the browser.
export default function AdminPage() {
  return <AdminStudio initialContent={{ ...seedContent, colleges: [] }} />;
}
