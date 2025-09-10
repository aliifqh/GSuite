import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendWhatsApp } from "@/lib/dripsender";
import { normalizeWhatsAppTo62 } from "@/lib/whatsapp";
import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const runtime = "nodejs";

const schema = z.object({
  requestId: z.string().min(1),
  reason: z.string().optional()
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
    const { requestId, reason } = parsed.data;

    const reqData = await prisma.signupRequest.findUnique({ where: { id: requestId } });
    if (!reqData) return NextResponse.json({ error: "not_found" }, { status: 404 });
    if (reqData.status !== "PENDING") return NextResponse.json({ error: "invalid_status" }, { status: 400 });

    await prisma.$transaction([
      prisma.signupRequest.update({ where: { id: reqData.id }, data: { status: "DECLINED", handledBy: session.user.email || undefined } }),
      prisma.auditLog.create({ data: { actor: `admin:${session.user.email}`, action: "DECLINE", metadata: { requestId: reqData.id, reason } } })
    ]);

    const wa = normalizeWhatsAppTo62(reqData.whatsapp);
    const apiKey = process.env.DRIPSENDER_API_KEY || "";
    const baseUrl = process.env.DRIPSENDER_BASE_URL || undefined;
    if (apiKey) {
      await sendWhatsApp({ apiKey, baseUrl }, {
        to: wa,
        message: `Maaf, permintaan akun ${reqData.username}@${reqData.domain} ditolak.${reason ? ` Alasan: ${reason}` : ""}`
      });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}


