import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateReadablePassword } from "@/lib/password";
import { createUser } from "@/lib/googleAdmin";
import { sendWhatsApp } from "@/lib/dripsender";
import { normalizeWhatsAppTo62 } from "@/lib/whatsapp";

const ALLOWED_DOMAIN = process.env.ALLOWED_DOMAIN || "almukmin.sch.id";
const DEFAULT_OU_PATH = process.env.DEFAULT_OU_PATH || "/public";

const schema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  username: z.string().min(3),
  whatsapp: z.string().min(8)
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
    const { firstName, lastName, username, whatsapp } = parsed.data;

    const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY;
    const impersonateEmail = process.env.GOOGLE_WORKSPACE_IMPERSONATE_EMAIL;
    if (!clientEmail || !privateKey || !impersonateEmail) {
      return NextResponse.json({ error: "google_env_missing" }, { status: 500 });
    }

    const temp = process.env.DEFAULT_TEMP_PASSWORD || generateReadablePassword(8);
    const primaryEmail = `${username}@${ALLOWED_DOMAIN}`;

    const user = await createUser({
      givenName: firstName,
      familyName: lastName,
      primaryEmail,
      password: temp,
      orgUnitPath: DEFAULT_OU_PATH,
    }, {
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, "\n"),
      impersonateEmail,
    });

    const wa = normalizeWhatsAppTo62(whatsapp);
    const apiKey = process.env.DRIPSENDER_API_KEY || "";
    const baseUrl = process.env.DRIPSENDER_BASE_URL || undefined;
    if (apiKey) {
      await sendWhatsApp({ apiKey, baseUrl }, {
        to: wa,
        message: `Akun kamu disetujui: ${primaryEmail}. Password sementara: ${temp}. Saat login pertama kamu wajib ganti password.`
      });
    }

    return NextResponse.json({ ok: true, user });
  } catch (e) {
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}


