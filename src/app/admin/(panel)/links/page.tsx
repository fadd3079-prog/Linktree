import { LinksManager } from "@/components/admin/links-manager";
import { getAllLinks } from "@/features/links/queries";

export default async function LinksPage() {
  const links = await getAllLinks();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Manajemen Tautan</h1>
        <p className="text-sm text-muted-foreground">
          Tambah, edit, aktif/nonaktif, featured, hapus, dan urutkan tautan halaman publik.
        </p>
      </div>
      <LinksManager initialLinks={links} />
    </div>
  );
}
