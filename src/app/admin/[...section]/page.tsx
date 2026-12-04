import { notFound } from "next/navigation";
import { requireRole } from "@/lib/workflow";
import OperationsPage from "@/app/ops/cases/page";
import CasePage from "@/app/ops/cases/[id]/page";
import IntakePage from "@/app/ops/copilot/page";
import ReviewsPage from "@/app/compliance/page";
import ProviderPage from "@/app/provider/page";
import { AdminAccounts } from "@/components/admin-accounts";
import TransportPage from "@/app/partner/page";
import { AdminCatalogue } from "@/components/admin-catalogue";
import { catalogueKind } from "@/lib/catalogue-admin";
import { PortalShell } from "@/components/portal-shell";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ section: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRole(["admin"]);
  const [screen, id, extra] = (await params).section;
  if (extra) notFound();
  if (screen === "catalogue" && catalogueKind(id))
    return (
      <PortalShell
        role="admin"
        title="Catalogue management"
        subtitle="Edit directories and control what patients can see."
      >
        <AdminCatalogue kind={id} />
      </PortalShell>
    );
  if (screen === "operations")
    return id ? (
      <CasePage params={Promise.resolve({ id })} />
    ) : (
      <OperationsPage />
    );
  if (id) notFound();
  if (screen === "providers")
    return <ProviderPage searchParams={searchParams} />;
  if (screen === "accounts") return <AdminAccounts />;
  if (screen === "intake") return <IntakePage />;
  if (screen === "reviews") return <ReviewsPage />;
  if (screen === "transport") return <TransportPage />;
  notFound();
}
