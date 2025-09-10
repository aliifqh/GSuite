import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendWhatsApp } from "@/lib/dripsender";
import { normalizeWhatsAppTo62 } from "@/lib/whatsapp";

const schema = z.object({
  username: z.string().min(3),
  whatsapp: z.string().min(8),
  reason: z.string().optional()
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
    const { username, whatsapp, reason } = parsed.data;

    const wa = normalizeWhatsAppTo62(whatsapp);
    const apiKey = process.env.DRIPSENDER_API_KEY || "";
    const baseUrl = process.env.DRIPSENDER_BASE_URL || undefined;
    if (apiKey) {
      await sendWhatsApp({ apiKey, baseUrl }, {
        to: wa,
        message: `Maaf, permintaan akun dengan username ${username} ditolak.${reason ? ` Alasan: ${reason}` : ""}`
      });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}


