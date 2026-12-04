import { notFound } from "next/navigation";
import { requireRole } from "@/lib/workflow";
import OperationsPage from "@/app/ops/cases/page";
import CasePage from "@/app/ops/cases/[id]/page";
import IntakePage from "@/app/ops/copilot/page";
import ReviewsPage from "@/app/compliance/page";
import TransportPage from "@/app/partner/page";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ section: string[] }>;
}) {
  await requireRole(["admin"]);
  const [screen, id, extra] = (await params).section;
  if (extra) notFound();
  if (screen === "operations")
    return id ? (
      <CasePage params={Promise.resolve({ id })} />
    ) : (
      <OperationsPage />
    );
  if (id) notFound();
  if (screen === "intake") return <IntakePage />;
  if (screen === "reviews") return <ReviewsPage />;
  if (screen === "transport") return <TransportPage />;
  notFound();
}
