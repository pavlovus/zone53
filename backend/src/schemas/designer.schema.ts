import { z } from "zod";

/** An application to become one of the 53 designers. */
export const designerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name cannot exceed 100 characters"),
  email: z.string().trim().email("Invalid email format").max(150, "Email cannot exceed 150 characters"),
  social: z.string().trim().min(2, "Social media must be at least 2 characters").max(300, "Social media cannot exceed 300 characters"),
  portfolio: z.string().trim().max(300, "Portfolio link cannot exceed 300 characters").optional().or(z.literal("")),
  mindset: z.string().trim().min(30, "Mindset must be at least 30 characters").max(1500, "Mindset cannot exceed 1500 characters"),
  // How they found out about Zone 53: the only optional answer
  source: z.string().trim().max(300, "Answer cannot exceed 300 characters").optional().or(z.literal("")),
  // Honeypot
  hp_field: z.string().optional(),
});

export type DesignerInput = z.infer<typeof designerSchema>;

/** Portfolio files: what we accept, and how big. */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_FILE_EXT = ["pdf", "png", "jpg", "jpeg", "webp", "zip"] as const;
