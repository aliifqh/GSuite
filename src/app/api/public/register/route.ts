import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isValidIndonesianPhone62, normalizeWhatsAppTo62 } from "@/lib/whatsapp";
import { prisma } from "@/lib/db";
import { randomToken, sha256 } from "@/lib/crypto";
import { sendWhatsApp } from "@/lib/dripsender";
import { Prisma } from "@prisma/client";

export const runtime = "nodejs";

const ALLOWED_DOMAIN = process.env.ALLOWED_DOMAIN || "almukmin.sch.id";

// Simple math captcha: client kirim a,b,ans. Server verifikasi.
const RegisterSchema = z.object({
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  username: z.string().trim().min(3).regex(/^[a-z0-9.]+$/),
  whatsapp: z.string().trim().min(8),
  captcha: z.object({ a: z.number(), b: z.number(), ans: z.number() })
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid_body" }, { status: 400 });
    }
    const { firstName, lastName, username, whatsapp, captcha } = parsed.data;

    if (captcha.a + captcha.b !== captcha.ans) {
      return NextResponse.json({ error: "captcha_failed" }, { status: 400 });
    }

    // Normalize WA to 62 and validate
    const wa62 = normalizeWhatsAppTo62(whatsapp);
    if (!isValidIndonesianPhone62(wa62)) {
      return NextResponse.json({ error: "invalid_whatsapp" }, { status: 400 });
    }

    // Rate limit: max 3 per 24h per WA atau username
    const since = new Date(Date.now() - 1000 * 60 * 60 * 24);
    const count = await prisma.signupRequest.count({ where: { createdAt: { gte: since }, OR: [ { whatsapp: wa62 }, { username } ] } });
    if (count >= 3) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

    // Persist to DB
    let request;
    try {
      request = await prisma.signupRequest.create({
        data: {
          firstName,
          lastName,
          username,
          domain: ALLOWED_DOMAIN,
          whatsapp: wa62,
          status: "PENDING"
        }
      });
    } catch (e: any) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        return NextResponse.json({ error: "username_taken" }, { status: 409 });
      }
      throw e;
    }

    // Create admin action tokens (accept/decline)
    const acceptRaw = randomToken(24);
    const declineRaw = randomToken(24);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 48); // 48h
    await prisma.adminActionToken.createMany({
      data: [
        { requestId: request.id, action: "ACCEPT", tokenHash: sha256(acceptRaw), expiresAt },
        { requestId: request.id, action: "DECLINE", tokenHash: sha256(declineRaw), expiresAt },
      ]
    });

    // Audit log
    await prisma.auditLog.create({ data: { actor: "system", action: "REGISTER_CREATED", metadata: { requestId: request.id, username, wa62 } } });

    // Send WA to user and admin
    const apiKey = process.env.DRIPSENDER_API_KEY || "";
    const baseUrl = process.env.DRIPSENDER_BASE_URL || undefined;
    const origin = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const acceptLink = `${origin}/api/admin/action/${acceptRaw}`;
    const declineLink = `${origin}/api/admin/action/${declineRaw}`;

    if (apiKey) {
      // User notify
      await sendWhatsApp({ apiKey, baseUrl }, {
        to: wa62,
        message: `Halo ${firstName}, request akun ${username}@${ALLOWED_DOMAIN} sudah diterima. Mohon tunggu verifikasi admin.`
      });
      // Admin notify (gunakan nomor admin dari env jika ada)
      const adminWa = process.env.ADMIN_WHATSAPP || "";
      if (adminWa) {
        await sendWhatsApp({ apiKey, baseUrl }, {
          to: adminWa,
          message: `Request baru: ${firstName} ${lastName} | ${username}@${ALLOWED_DOMAIN} | WA ${wa62}\nAccept: ${acceptLink}\nDecline: ${declineLink}`
        });
      }
    }

    return NextResponse.json({ ok: true, id: request.id });
  } catch (e) {
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}


