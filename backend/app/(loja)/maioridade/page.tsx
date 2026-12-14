import type { Metadata } from "next";
import AdultAccessGate from "@/components/loja/AdultAccessGate";
import { verifiedAdultPage } from "@/lib/adult-page-access";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Acesso à área adulta", robots: { index: false, follow: false } };
export default async function AgeAccessPage() {
  if (await verifiedAdultPage()) redirect("/categoria/sex-shop");
  return <AdultAccessGate />;
}
