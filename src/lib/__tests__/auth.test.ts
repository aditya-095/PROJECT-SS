import { describe, expect, it } from "vitest";
import { signSessionToken, verifySessionToken } from "@/lib/auth";
import {
  forgotPasswordSchema,
  resendOtpSchema,
  resetPasswordSchema,
  signupSchema,
  verifyEmailSchema,
} from "@/lib/validations/auth";

describe("Phase 1 Auth & Validation", () => {
  it("signs and verifies a session JWT payload", async () => {
    const token = await signSessionToken({
      userId: "user_123",
      role: "TENANT",
      gender: "BOYS",
      name: "Aarav",
      email: "aarav@example.com",
    });

    const verified = await verifySessionToken(token);
    expect(verified).toEqual({
      userId: "user_123",
      role: "TENANT",
      gender: "BOYS",
      name: "Aarav",
      email: "aarav@example.com",
    });
  });

  it("rejects tampered JWT tokens", async () => {
    const verified = await verifySessionToken("invalid.token.here");
    expect(verified).toBeNull();
  });

  it("requires gender for TENANT signup", () => {
    const missingGender = signupSchema.safeParse({
      name: "Aarav",
      email: "aarav@example.com",
      password: "password123",
      role: "TENANT",
      phone: "9876543210",
    });
    expect(missingGender.success).toBe(false);

    const validTenant = signupSchema.safeParse({
      name: "Aarav",
      email: "aarav@example.com",
      password: "password123",
      role: "TENANT",
      gender: "BOYS",
      phone: "9876543210",
    });
    expect(validTenant.success).toBe(true);
  });

  it("allows OWNER signup without gender", () => {
    const validOwner = signupSchema.safeParse({
      name: "Meera",
      email: "meera@example.com",
      password: "password123",
      role: "OWNER",
      phone: "9876543210",
    });
    expect(validOwner.success).toBe(true);
  });

  it("validates 6-digit OTP verification and resend payloads", () => {
    expect(
      verifyEmailSchema.safeParse({
        email: "user@gmail.com",
        code: "123456",
      }).success
    ).toBe(true);

    expect(
      verifyEmailSchema.safeParse({
        email: "user@gmail.com",
        code: "12ab",
      }).success
    ).toBe(false);

    expect(
      resendOtpSchema.safeParse({ email: "user@gmail.com" }).success
    ).toBe(true);
  });

  it("validates forgot-password and reset-password payloads", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "USER@GMAIL.COM" }).success
    ).toBe(true);
    expect(
      forgotPasswordSchema.safeParse({ email: "not-an-email" }).success
    ).toBe(false);

    expect(
      resetPasswordSchema.safeParse({
        email: "user@gmail.com",
        code: "654321",
        newPassword: "newpassword123",
      }).success
    ).toBe(true);

    expect(
      resetPasswordSchema.safeParse({
        email: "user@gmail.com",
        code: "123",
        newPassword: "newpassword123",
      }).success
    ).toBe(false);

    expect(
      resetPasswordSchema.safeParse({
        email: "user@gmail.com",
        code: "654321",
        newPassword: "short",
      }).success
    ).toBe(false);
  });
});
