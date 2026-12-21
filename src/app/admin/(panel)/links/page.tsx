import { LinksManager } from "@/components/admin/links-manager";
import { RefreshButton } from "@/components/admin/refresh-button";
import { getAllLinks } from "@/features/links/queries";

export const dynamic = "force-dynamic";

export default async function LinksPage() {
  const links = await getAllLinks();
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] font-bold tracking-[-0.45px] text-[var(--lt-text-primary)]">
          Links
        </h1>
        <RefreshButton />
      </div>
      <LinksManager initialLinks={links} />
    </div>
  );
}
