import type { Metadata } from "next";
import { IdCard } from "@/components/public/id-card";
import { LinkCards, SocialIcons } from "@/components/public/link-list";
import { MotionShell } from "@/components/public/motion-shell";
import { Reveal } from "@/components/public/reveal";
import { VisitTracker } from "@/components/public/visit-tracker";
import { ThemeToggle } from "@/components/theme-toggle";
import { getPublicLinks } from "@/features/links/queries";
import { BASE_OPEN_GRAPH } from "@/lib/seo";
import type { LinkRow } from "@/lib/types";

export const revalidate = 3600;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { ...BASE_OPEN_GRAPH, url: "/" },
};

function groupByCategory(links: LinkRow[]) {
  const groups = new Map<string, LinkRow[]>();
  for (const link of links) {
    const list = groups.get(link.type) ?? [];
    list.push(link);
    groups.set(link.type, list);
  }
  return [...groups.entries()];
}

export default async function HomePage() {
  let links: LinkRow[] = [];
  let loadError = false;
  try {
    links = await getPublicLinks();
  } catch {
    loadError = true;
  }

  const social = links.filter((link) => link.type === "social");
  const rest = links.filter((link) => link.type !== "social");
  const groups = groupByCategory(rest);
  const groupsWithDelay: { category: string; items: LinkRow[]; baseDelay: number }[] = [];
  let offset = 0;
  for (const [category, items] of groups) {
    groupsWithDelay.push({
      category,
      items,
      baseDelay: Math.min(0.11 + offset * 0.025, 0.3),
    });
    offset += items.length;
  }
  const currentYear = new Date().getFullYear();

  return (
    <main className="linktree-canvas flex justify-center">
      <VisitTracker />
      <MotionShell>
        <div className="relative flex min-h-screen w-full min-w-0 max-w-[580px] flex-col items-center justify-between px-4 pt-0 pb-10 text-center">
          <div className="w-full">
            <header className="mb-4 flex flex-col items-center">
              <h1 className="sr-only">Mufaddhol — Fadd Graphics</h1>
              <IdCard />
            </header>

            <section className="mx-auto min-h-[70vh] w-full max-w-[480px]" aria-label="Links">
              {loadError ? (
                <div className="linktree-card mx-1.5 rounded-[12px] p-6 text-center">
                  <p className="text-[14.5px] font-semibold text-[var(--lt-text-primary)]">
                    Links unavailable.
                  </p>
                </div>
              ) : links.length === 0 ? (
                <div className="linktree-card mx-1.5 rounded-[12px] p-6 text-center">
                  <p className="text-[14px] font-medium text-[var(--lt-text-secondary)]">
                    No links yet.
                  </p>
                </div>
              ) : (
                <>
                  <SocialIcons links={social} />
                  {groupsWithDelay.map(({ category, items, baseDelay }) => (
                    <div key={category} className="flex w-full flex-col pt-1 pb-2">
                      <Reveal delay={Math.max(baseDelay - 0.02, 0.08)}>
                        <h2 className="mx-2 mt-2.5 mb-[5px] text-left text-[12px] font-semibold tracking-[-0.2px] text-[var(--lt-text-primary)] md:mx-2.5 md:mt-3 md:mb-1.5 md:text-[13px]">
                          {category}
                        </h2>
                      </Reveal>
                      <LinkCards links={items} baseDelay={baseDelay} />
                    </div>
                  ))}
                </>
              )}
            </section>
          </div>

          <footer className="mt-8 mb-3 flex items-center justify-center gap-3">
            <p className="text-[12px] leading-[22px] font-normal tracking-[-0.1px] text-[var(--lt-text-tertiary)] md:text-[13px]">
              © {currentYear} Fadd Graphics. All rights reserved.{" "}
              <a
                href="https://faddgraphics.my.id"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[var(--lt-text-secondary)] opacity-85 transition hover:text-[var(--lt-text-primary)] hover:opacity-100"
              >
                Mufaddhol
              </a>
            </p>
            <ThemeToggle size={30} />
          </footer>
        </div>
      </MotionShell>
    </main>
  );
}
