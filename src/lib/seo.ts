import type { Metadata } from "next";

export const OG_ID_CARD = {
  url: "/og-idcard.jpg",
  width: 1200,
  height: 630,
  alt: "Mufaddhol — @fadd.fadhol, Fadd Graphics ID card",
  type: "image/jpeg",
} as const;

export const SITE_TITLE = "Mufaddhol - Fadd Graphics";
export const SITE_DESCRIPTION =
  "Design, creative media, and tech portfolio by Mufaddhol (Fadd Graphics).";

export const BASE_OPEN_GRAPH: NonNullable<Metadata["openGraph"]> = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  images: [OG_ID_CARD],
  locale: "id_ID",
  type: "website",
  siteName: "Fadd Graphics",
};
