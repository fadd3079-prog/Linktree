import { LinksManager } from "@/components/admin/links-manager";
import { AdminPageHeader } from "@/components/admin/page-header";
import { getAllLinks } from "@/features/links/queries";

export const dynamic = "force-dynamic";

export default async function LinksPage() {
  const links = await getAllLinks();
  return (
    <div className="space-y-6">
      <AdminPageHeader title="Links" />
      <LinksManager initialLinks={links} />
    </div>
  );
}
