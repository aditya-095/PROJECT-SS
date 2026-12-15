import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma, withDbRetry } from "@/lib/prisma";
import { resetPasswordSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid password reset details",
        },
        { status: 400 }
      );
    }

    const { email, code, newPassword } = parsed.data;

    const user = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          verificationCode: true,
          verificationCodeExpiresAt: true,
        },
      })
    );

    if (!user) {
      return NextResponse.json(
        { error: "Account not found." },
        { status: 404 }
      );
    }

    if (
      !user.verificationCode ||
      !user.verificationCodeExpiresAt ||
      user.verificationCodeExpiresAt.getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: "Reset code expired. Please request a new code." },
        { status: 410 }
      );
    }

    if (user.verificationCode !== code) {
      return NextResponse.json(
        { error: "Incorrect 6-digit reset code. Please check your inbox." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await withDbRetry(() =>
      prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          emailVerified: true,
          verificationCode: null,
          verificationCodeExpiresAt: null,
        },
      })
    );

    return NextResponse.json({
      ok: true,
      message: "Your password has been updated. You can now sign in.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { error: "Could not reset password. Please try again." },
      { status: 500 }
    );
  }
}
