import { z } from "zod";

const photoItemSchema = z
  .string()
  .trim()
  .refine((val) => {
    if (val.startsWith("https://") || val.startsWith("http://")) {
      try {
        new URL(val);
        return true;
      } catch {
        return false;
      }
    }
    if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val)) {
      return val.length <= 750_000;
    }
    return false;
  }, "Each photo must be a valid image URL (http/https) or uploaded image under 500KB");

export const listingBaseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Title must be at least 5 characters")
    .max(120, "Title must be at most 120 characters"),
  description: z
    .string()
    .trim()
    .max(1000, "Description must be at most 1000 characters")
    .optional()
    .nullable(),
  listingType: z.enum(["WHOLE_HOUSE", "HOSTEL_BED"]),
  houseCategory: z.enum([
    "ONE_BHK",
    "TWO_BHK",
    "STUDIO",
    "SINGLE_ROOM",
    "PG_HOSTEL",
  ]),
  gender: z.enum(["BOYS", "GIRLS"]).nullable().optional(),
  city: z.string().trim().min(2, "City is required").max(60),
  locality: z.string().trim().min(2, "Locality is required").max(80),
  monthlyRent: z.coerce
    .number()
    .int()
    .min(500, "Monthly rent must be at least ₹500")
    .max(500000),
  securityDeposit: z.coerce
    .number()
    .int()
    .min(0, "Security deposit cannot be negative")
    .max(2000000),
  maintenance: z.coerce
    .number()
    .int()
    .min(0, "Maintenance cannot be negative")
    .max(100000)
    .default(0),
  furnishing: z.enum(["FURNISHED", "SEMI_FURNISHED", "UNFURNISHED"]),
  bedrooms: z.coerce.number().int().min(1).max(10).default(1),
  bathrooms: z.coerce.number().int().min(1).max(10).default(1),
  floorInfo: z.string().trim().max(60).optional().nullable(),
  bedCount: z.coerce.number().int().min(1).max(100).default(1),
  photos: z.array(photoItemSchema).max(6, "Maximum 6 photos allowed").default([]),
});

export const createListingSchema = listingBaseSchema
  .superRefine((data, ctx) => {
    if (data.listingType === "HOSTEL_BED" && !data.gender) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["gender"],
        message: "Gender selection (Boys or Girls) is required for hostel beds",
      });
    }
  })
  .transform((data) => ({
    ...data,
    gender: data.gender ?? null,
    bedCount: data.listingType === "WHOLE_HOUSE" ? 1 : data.bedCount,
  }));

export const updateListingSchema = listingBaseSchema
  .extend({
    status: z.enum(["AVAILABLE", "RENTED", "HIDDEN"]).optional(),
  })
  .partial()
  .superRefine((data, ctx) => {
    if (
      data.listingType === "HOSTEL_BED" &&
      data.bedCount !== undefined &&
      data.bedCount < 1
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["bedCount"],
        message: "Hostel listings must have at least 1 available bed",
      });
    }
  });

export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
