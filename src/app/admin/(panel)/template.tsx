import type { ReactNode } from "react";

/** Subtle CSS-only transition between admin tabs (respects prefers-reduced-motion). */
export default function AdminTemplate({ children }: { children: ReactNode }) {
  return (
    <div className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-200">
      {children}
    </div>
  );
}
