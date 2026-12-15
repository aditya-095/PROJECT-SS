import { z } from "zod";

const phoneSchema = z
  .string()
  .trim()
  .min(10, "Enter a valid 10-digit phone number")
  .max(16, "Phone number is too long")
  .regex(/^[+\d][\d\s-]{8,15}$/, "Enter a valid phone number");

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    email: z.string().trim().toLowerCase().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters").max(100),
    role: z.enum(["TENANT", "OWNER"]),
    gender: z.enum(["BOYS", "GIRLS"]).nullable().optional(),
    phone: phoneSchema,
    whatsapp: phoneSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "TENANT" && !data.gender) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["gender"],
        message: "Gender selection is required for tenants to enforce listing rules",
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const verifyEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit verification code sent to your email"),
});

export const resendOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit reset code sent to your email"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
