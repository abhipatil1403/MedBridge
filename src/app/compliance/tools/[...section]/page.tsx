import { WorkspaceToolPage } from "@/components/workspace-tool-page";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ section: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <WorkspaceToolPage
      root="compliance"
      section={(await params).section}
      searchParams={searchParams}
    />
  );
}
