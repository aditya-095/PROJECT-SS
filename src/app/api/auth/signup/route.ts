import crypto from "crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sendVerificationCodeEmail } from "@/lib/email";
import { hasValidMailDomain } from "@/lib/mail-domain";
import { prisma, withDbRetry } from "@/lib/prisma";
import { signupSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid signup details",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, password, role, gender, phone, whatsapp } = parsed.data;

    const validDomain = await hasValidMailDomain(email);
    if (!validDomain) {
      return NextResponse.json(
        { error: "This email domain cannot receive mail. Please use a real Gmail or valid email address." },
        { status: 400 }
      );
    }

    const existing = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { email },
        select: { id: true, emailVerified: true },
      })
    );

    if (existing && existing.emailVerified) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationCode = crypto.randomInt(100000, 1000000).toString();
    const verificationCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    const userData = {
      name,
      email,
      passwordHash,
      role,
      gender: role === "TENANT" ? (gender ?? null) : (gender ?? null),
      phone,
      whatsapp: whatsapp?.trim() || phone,
      emailVerified: false,
      verificationCode,
      verificationCodeExpiresAt,
    };

    const user = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: userData,
          select: { id: true, email: true, name: true },
        })
      : await prisma.user.create({
          data: userData,
          select: { id: true, email: true, name: true },
        });

    const emailResult = await sendVerificationCodeEmail({
      to: user.email,
      name: user.name,
      code: verificationCode,
    });

    if (!emailResult.delivered && process.env.SMTP_USER && process.env.SMTP_PASS) {
      return NextResponse.json(
        { error: "Could not send verification email to that address. Please check the email and try again." },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        requiresVerification: true,
        email: user.email,
        message: "Verification code sent to your email.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Could not create account. Please try again." },
      { status: 500 }
    );
  }
}
