import crypto from "crypto";
import { NextResponse } from "next/server";
import { sendPasswordResetCodeEmail } from "@/lib/email";
import { prisma, withDbRetry } from "@/lib/prisma";
import { forgotPasswordSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);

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
        },
      })
    );

    if (!user) {
      return NextResponse.json(
        { error: "No account found with this email address." },
        { status: 404 }
      );
    }

    const resetCode = crypto.randomInt(100000, 1000000).toString();
    const resetCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await withDbRetry(() =>
      prisma.user.update({
        where: { id: user.id },
        data: {
          verificationCode: resetCode,
          verificationCodeExpiresAt: resetCodeExpiresAt,
        },
      })
    );

    const emailResult = await sendPasswordResetCodeEmail({
      to: user.email,
      name: user.name,
      code: resetCode,
    });

    if (
      !emailResult.delivered &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
    ) {
      return NextResponse.json(
        {
          error:
            "Could not send reset code email to that address. Please check your email and try again.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      email: user.email,
      message: "A 6-digit password reset code was sent to your inbox.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "Could not send password reset code. Please try again." },
      { status: 500 }
    );
  }
}
