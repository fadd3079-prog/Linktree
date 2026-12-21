import { z } from "zod";

export const linkSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(120),
  subtitle: z.string().trim().max(160),
  badge: z.string().trim().max(40),
  url: z
    .string()
    .trim()
    .min(1, "URL is required.")
    .refine(
      (value) =>
        value.startsWith("mailto:") ||
        value.startsWith("tel:") ||
        /^https?:\/\//i.test(value),
      "Use http://, https://, mailto:, or tel:.",
    ),
  type: z.string().trim().min(1, "Category is required.").max(80),
  icon: z.string().trim().min(1).max(120),
  featured: z.boolean(),
  on: z.boolean(),
});

export type LinkInput = z.infer<typeof linkSchema>;
