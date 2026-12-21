export const dynamic = "force-dynamic";
import { LinksManager } from "@/components/admin/links-manager";
import { getAllLinks } from "@/features/links/queries";

export default async function LinksPage() {
  const links = await getAllLinks();
  return (
    <div className="space-y-5">
      <h1 className="text-[24px] font-bold tracking-[-0.45px] text-[var(--lt-text-primary)]">
        Links
      </h1>
      <LinksManager initialLinks={links} />
    </div>
  );
}
