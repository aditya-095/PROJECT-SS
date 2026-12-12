import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { prisma, withDbRetry } from "@/lib/prisma";
import { verifyEmailSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = verifyEmailSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid verification code" },
        { status: 400 }
      );
    }

    const { email, code } = parsed.data;

    const user = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          gender: true,
          phone: true,
          whatsapp: true,
          emailVerified: true,
          verificationCode: true,
          verificationCodeExpiresAt: true,
        },
      })
    );

    if (!user) {
      return NextResponse.json(
        { error: "Account not found" },
        { status: 404 }
      );
    }

    if (user.emailVerified) {
      await setSessionCookie({
        userId: user.id,
        role: user.role,
        gender: user.gender,
        name: user.name,
        email: user.email,
      });
      return NextResponse.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          gender: user.gender,
          phone: user.phone,
          whatsapp: user.whatsapp,
        },
      });
    }

    if (
      !user.verificationCode ||
      !user.verificationCodeExpiresAt ||
      user.verificationCodeExpiresAt.getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: "Verification code expired. Please request a new code." },
        { status: 410 }
      );
    }

    if (user.verificationCode !== code) {
      return NextResponse.json(
        { error: "Incorrect 6-digit verification code. Please check your inbox." },
        { status: 400 }
      );
    }

    const verified = await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        verificationCode: null,
        verificationCodeExpiresAt: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        gender: true,
        phone: true,
        whatsapp: true,
      },
    });

    await setSessionCookie({
      userId: verified.id,
      role: verified.role,
      gender: verified.gender,
      name: verified.name,
      email: verified.email,
    });

    return NextResponse.json({ user: verified });
  } catch (error) {
    console.error("Verify email error:", error);
    return NextResponse.json(
      { error: "Could not verify email. Please try again." },
      { status: 500 }
    );
  }
}
