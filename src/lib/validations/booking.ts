import { z } from "zod";

export const createBookingSchema = z.object({
  listingId: z.string().trim().min(1, "Listing ID is required"),
  message: z
    .string()
    .trim()
    .max(500, "Message must be at most 500 characters")
    .optional()
    .nullable(),
});

export const respondBookingSchema = z.object({
  action: z.enum(["confirm", "decline"]),
});

export const respondByTokenSchema = z.object({
  token: z.string().trim().min(16, "Invalid action token"),
  action: z.enum(["confirm", "decline"]),
});
