import crypto from "crypto";
import { NextResponse } from "next/server";
import { sendVerificationCodeEmail } from "@/lib/email";
import { prisma, withDbRetry } from "@/lib/prisma";
import { resendOtpSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resendOtpSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Valid email is required" },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    const user = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          name: true,
          email: true,
          emailVerified: true,
        },
      })
    );

    if (!user) {
      return NextResponse.json(
        { error: "No pending account found for this email" },
        { status: 404 }
      );
    }

    if (user.emailVerified) {
      return NextResponse.json(
        { error: "This email is already verified. Please sign in." },
        { status: 400 }
      );
    }

    const verificationCode = crypto.randomInt(100000, 1000000).toString();
    const verificationCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { verificationCode, verificationCodeExpiresAt },
    });

    await sendVerificationCodeEmail({
      to: user.email,
      name: user.name,
      code: verificationCode,
    });

    return NextResponse.json({
      ok: true,
      message: "A fresh 6-digit verification code was sent to your inbox.",
    });
  } catch (error) {
    console.error("Resend OTP error:", error);
    return NextResponse.json(
      { error: "Could not resend verification code. Please try again." },
      { status: 500 }
    );
  }
}
