import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateReadablePassword } from "@/lib/password";
import { createUser } from "@/lib/googleAdmin";
import { sendWhatsApp } from "@/lib/dripsender";
import { normalizeWhatsAppTo62 } from "@/lib/whatsapp";
import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const runtime = "nodejs";

const ALLOWED_DOMAIN = process.env.ALLOWED_DOMAIN || "almukmin.sch.id";
const DEFAULT_OU_PATH = process.env.DEFAULT_OU_PATH || "/public";

const schema = z.object({
  requestId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
    const { requestId } = parsed.data;

    const reqData = await prisma.signupRequest.findUnique({ where: { id: requestId } });
    if (!reqData) return NextResponse.json({ error: "not_found" }, { status: 404 });
    if (reqData.status !== "PENDING") return NextResponse.json({ error: "invalid_status" }, { status: 400 });

    const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY;
    const impersonateEmail = process.env.GOOGLE_WORKSPACE_IMPERSONATE_EMAIL;
    if (!clientEmail || !privateKey || !impersonateEmail) {
      return NextResponse.json({ error: "google_env_missing" }, { status: 500 });
    }

    const temp = process.env.DEFAULT_TEMP_PASSWORD || generateReadablePassword(8);
    const primaryEmail = `${reqData.username}@${ALLOWED_DOMAIN}`;

    await createUser({
      givenName: reqData.firstName,
      familyName: reqData.lastName,
      primaryEmail,
      password: temp,
      orgUnitPath: DEFAULT_OU_PATH,
    }, {
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, "\n"),
      impersonateEmail,
    });

    await prisma.$transaction([
      prisma.signupRequest.update({ where: { id: reqData.id }, data: { status: "COMPLETED", emailFinal: primaryEmail, handledBy: session.user.email || undefined } }),
      prisma.auditLog.create({ data: { actor: `admin:${session.user.email}`, action: "ACCEPT", metadata: { requestId: reqData.id, email: primaryEmail } } })
    ]);

    const wa = normalizeWhatsAppTo62(reqData.whatsapp);
    const apiKey = process.env.DRIPSENDER_API_KEY || "";
    const baseUrl = process.env.DRIPSENDER_BASE_URL || undefined;
    if (apiKey) {
      await sendWhatsApp({ apiKey, baseUrl }, {
        to: wa,
        message: `Akun kamu disetujui: ${primaryEmail}. Password sementara: ${temp}. Saat login pertama kamu wajib ganti password.`
      });
    }

    return NextResponse.json({ ok: true, email: primaryEmail });
  } catch (e) {
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}


