export type LinkRow = {
  _id: string;
  title: string;
  subtitle: string;
  badge: string;
  url: string;
  type: string;
  icon: string;
  featured: boolean;
  on: boolean;
  order: number;
  clicks: number;
  totalClicks: number;
  createdAt: string;
  updatedAt: string;
};

export type BreakdownItem = { name: string; value: number };

export type RecentLog = {
  id: string;
  timestamp: string;
  time_wib: string;
  title: string;
  url: string;
  origin: string;
  referer: string;
  os: string;
  browser: string;
  device: string;
  ip: string;
  is_bot: boolean;
};

export type DayOfWeekItem = {
  dow?: number;
  day: string;
  Mobile: number;
  Desktop: number;
  Tablet: number;
  "Tidak diketahui"?: number;
  total: number;
};

export type TopLinkItem = {
  key?: string;
  title: string;
  url: string;
  clicks: number;
  isDeleted?: boolean;
};

export type DashboardStats = {
  timezone: string;
  generatedAt: string;
  botCount?: number;
  devCount?: number;
  kpi: {
    totalClicks: number;
    uniqueVisitors: number;
    todayClicks: number;
    totalLinks: number;
    activeLinks: number;
  };
  dailyTrends: { date: string; clicks: number }[];
  osBreakdown: BreakdownItem[];
  browserBreakdown: BreakdownItem[];
  deviceBreakdown: BreakdownItem[];
  dayOfWeekData: DayOfWeekItem[];
  top10Links: TopLinkItem[];
  recentLogs?: RecentLog[];
};

export type ClickLog = RecentLog & {
  linkId: string | null;
  dateString: string | null;
  user_agent: string;
  visitor_key: string | null;
};

export const ICON_OPTIONS = [
  "/insta.svg",
  "/whatsapp.svg",
  "/tiktok.svg",
  "/web.svg",
  "/mail.svg",
  "/download.svg",
  "/youtube.svg",
  "/linkedin.svg",
  "/github.svg",
  "/threads.svg",
  "/heart.svg",
  "/title.svg",
  "/favicon.svg",
] as const;
