import { z } from "zod";

const currentYear = new Date().getFullYear();

// Fields shared by the upload form and the edit-details dialog.
// Everything is a string here because HTML inputs always give strings.
export const paperMetadataSchema = z.object({
  unit: z
    .string()
    .trim()
    .min(1, "Enter a unit code or name")
    .max(120, "Keep the unit code or name under 120 characters"),
  title: z
    .string()
    .trim()
    .min(1, "Give the paper a title")
    .max(250, "Keep the title under 250 characters"),
  author: z.string().trim().max(250, "Keep the author under 250 characters"),
  abstract: z.string().trim().max(5000, "Keep the abstract under 5000 characters"),
  publicationYear: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === "" ||
        (/^\d{4}$/.test(value) && Number(value) >= 1900 && Number(value) <= currentYear + 1),
      "Enter a valid 4-digit year"
    ),
});

export const uploadSchema = paperMetadataSchema.extend({
  tags: z.string().trim().max(300, "Keep the tags under 300 characters"),
});
