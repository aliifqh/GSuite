import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sha256 } from "@/lib/crypto";
import { generateReadablePassword } from "@/lib/password";
import { createUser } from "@/lib/googleAdmin";
import { sendWhatsApp } from "@/lib/dripsender";
import { normalizeWhatsAppTo62 } from "@/lib/whatsapp";
export const runtime = "nodejs";

const ALLOWED_DOMAIN = process.env.ALLOWED_DOMAIN || "almukmin.sch.id";
const DEFAULT_OU_PATH = process.env.DEFAULT_OU_PATH || "/public";

export async function GET(req: NextRequest, { params }: { params: { token: string } }) {
  const raw = params.token;
  const tokenHash = sha256(raw);
  const now = new Date();
  const token = await prisma.adminActionToken.findFirst({
    where: { tokenHash, usedAt: null, expiresAt: { gt: now } },
    include: { request: true }
  });
  if (!token || !token.request) return NextResponse.json({ error: "invalid_token" }, { status: 400 });

  if (token.action === "DECLINE") {
    await prisma.$transaction([
      prisma.signupRequest.update({ where: { id: token.requestId }, data: { status: "DECLINED" } }),
      prisma.adminActionToken.update({ where: { id: token.id }, data: { usedAt: new Date() } }),
      prisma.auditLog.create({ data: { actor: "system", action: "DECLINE_TOKEN", metadata: { requestId: token.requestId } } })
    ]);
    const apiKey = process.env.DRIPSENDER_API_KEY || "";
    const baseUrl = process.env.DRIPSENDER_BASE_URL || undefined;
    if (apiKey) {
      await sendWhatsApp({ apiKey, baseUrl }, {
        to: normalizeWhatsAppTo62(token.request.whatsapp),
        message: `Maaf, permintaan akun ${token.request.username}@${token.request.domain} ditolak.`
      });
    }
    return NextResponse.json({ ok: true, action: "DECLINE" });
  }

  // ACCEPT
  const reqData = token.request;
  const temp = process.env.DEFAULT_TEMP_PASSWORD || generateReadablePassword(8);
  const primaryEmail = `${reqData.username}@${ALLOWED_DOMAIN}`;
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL!;
  const privateKey = (process.env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n");
  const impersonateEmail = process.env.GOOGLE_WORKSPACE_IMPERSONATE_EMAIL!;
  await createUser({
    givenName: reqData.firstName,
    familyName: reqData.lastName,
    primaryEmail,
    password: temp,
    orgUnitPath: DEFAULT_OU_PATH,
  }, { clientEmail, privateKey, impersonateEmail });

  await prisma.$transaction([
    prisma.signupRequest.update({ where: { id: token.requestId }, data: { status: "COMPLETED", emailFinal: primaryEmail } }),
    prisma.adminActionToken.update({ where: { id: token.id }, data: { usedAt: new Date() } }),
    prisma.auditLog.create({ data: { actor: "system", action: "ACCEPT_TOKEN", metadata: { requestId: token.requestId, email: primaryEmail } } })
  ]);

  const apiKey = process.env.DRIPSENDER_API_KEY || "";
  const baseUrl = process.env.DRIPSENDER_BASE_URL || undefined;
  if (apiKey) {
    await sendWhatsApp({ apiKey, baseUrl }, {
      to: normalizeWhatsAppTo62(reqData.whatsapp),
      message: `Akun kamu disetujui: ${primaryEmail}. Password sementara: ${temp}. Saat login pertama kamu wajib ganti password.`
    });
  }

  return NextResponse.json({ ok: true, action: "ACCEPT", email: primaryEmail });
}


