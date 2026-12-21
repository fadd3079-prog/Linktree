import Image from "next/image";
import { LinkCards, SocialIcons } from "@/components/public/link-list";
import { MotionShell } from "@/components/public/motion-shell";
import { Reveal } from "@/components/public/reveal";
import { VisitTracker } from "@/components/public/visit-tracker";
import { ThemeToggle } from "@/components/theme-toggle";
import { getPublicLinks } from "@/features/links/queries";
import type { LinkRow } from "@/lib/types";

export const revalidate = 3600;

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
      {/* Hidden SVG clipPath matching Clone-Linktree's signature squircle/hex avatar */}
      <svg width={0} height={0} className="absolute" aria-hidden="true">
        <defs>
          <clipPath id="linktree-hex" clipPathUnits="objectBoundingBox" transform="scale(0.005)">
            <path d="M193.248 73.9547C185.95 57.6268 177.44 41.9442 167.798 27.0561L164.688 22.3002C160.859 16.3899 155.841 11.4612 149.998 7.87254C144.155 4.28382 137.633 2.12515 130.908 1.5534L125.448 1.08526C108.508 -0.361754 91.4873 -0.361754 74.5479 1.08526L69.0879 1.5534C62.3625 2.12515 55.8413 4.28382 49.9981 7.87254C44.155 11.4612 39.1367 16.3899 35.3079 22.3002L32.1979 27.0986C22.5561 41.9868 14.0458 57.6693 6.74789 73.9972L4.39789 79.2531C1.50233 85.7356 0 92.8227 0 100C0 107.177 1.50233 114.264 4.39789 120.747L6.74789 126.003C14.0458 142.331 22.5561 158.014 32.1979 172.901L35.3079 177.7C39.1367 183.61 44.155 188.539 49.9981 192.128C55.8413 195.717 62.3625 197.875 69.0879 198.447L74.5479 198.915C91.4873 200.362 108.508 200.362 125.448 198.915L130.908 198.447C137.638 197.868 144.163 195.7 150.006 192.099C155.85 188.499 160.865 183.558 164.688 177.636L167.798 172.838C177.44 157.95 185.95 142.267 193.248 125.939L195.598 120.683C198.493 114.2 199.996 107.114 199.996 99.9362C199.996 92.7589 198.493 85.6718 195.598 79.1893L193.248 73.9547Z" />
          </clipPath>
        </defs>
      </svg>

      <MotionShell>
        <div className="flex min-h-screen w-full max-w-[580px] flex-col items-center justify-between px-4 pt-6 pb-10 text-center">
          <div className="w-full">
            <div className="mb-1 flex w-full justify-end">
              <ThemeToggle size={34} />
            </div>

            <header className="mt-3 mb-2.5 flex flex-col items-center md:mt-8">
              <Reveal immediate>
                <div className="relative mb-3.5 size-[88px]">
                  <div className="linktree-avatar-wrap relative flex size-full items-center justify-center">
                    <div className="linktree-hex-clip absolute inset-0 bg-[var(--lt-bg-primary)]" />
                    <div className="linktree-hex-clip absolute inset-[3px] bg-[var(--lt-bg-primary)]" />
                    <Image
                      src="/avatar.png"
                      alt="Mufaddhol"
                      width={82}
                      height={82}
                      priority
                      fetchPriority="high"
                      className="linktree-hex-clip relative size-[82px] object-cover"
                    />
                  </div>
                </div>
              </Reveal>

              <Reveal immediate delay={0.04}>
                <div className="flex flex-col items-center">
                  <h1 className="linktree-name-gradient inline-block text-[24px] leading-[1.2] font-extrabold tracking-[-0.6px] md:text-[28px]">
                    Mufaddhol
                  </h1>
                  <p className="mt-1 text-[13px] font-medium tracking-[-0.1px] md:text-[14px]">
                    <a
                      href="https://faddgraphics.my.id"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[var(--lt-text-secondary)] opacity-85 transition hover:text-[var(--lt-text-primary)] hover:opacity-100"
                    >
                      @fadd.graphics
                    </a>
                  </p>
                </div>
              </Reveal>

              <Reveal delay={0.05}>
                <div className="mx-auto mt-1 flex max-w-[460px] flex-col items-center">
                  <p className="px-2 text-[14px] leading-[20px] font-semibold tracking-[-0.2px] text-[var(--lt-text-primary)] md:px-4 md:text-[16px] md:leading-[24px]">
                    Design, Creative Media &amp; Tech
                  </p>
                  <p className="mt-1 mb-3 px-3 text-[12.5px] leading-[18px] font-normal tracking-[-0.1px] text-[var(--lt-text-secondary)] md:text-[13.5px] md:leading-[19px]">
                    Portfolio • Business Inquiries • Products
                  </p>
                </div>
              </Reveal>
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

          <footer className="mt-8 mb-3">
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
          </footer>
        </div>
      </MotionShell>
    </main>
  );
}
