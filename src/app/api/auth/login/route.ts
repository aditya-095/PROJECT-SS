import crypto from "crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { setSessionCookie } from "@/lib/auth";
import { sendVerificationCodeEmail } from "@/lib/email";
import { prisma, withDbRetry } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid email or password" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    const user = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          name: true,
          email: true,
          passwordHash: true,
          role: true,
          gender: true,
          phone: true,
          whatsapp: true,
          emailVerified: true,
        },
      })
    );

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (!user.emailVerified) {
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

      return NextResponse.json(
        {
          error:
            "Your email is not verified yet. Enter the 6-digit code we just sent to your inbox.",
          requiresVerification: true,
          email: user.email,
        },
        { status: 403 }
      );
    }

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
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Could not sign in. Please try again." },
      { status: 500 }
    );
  }
}
