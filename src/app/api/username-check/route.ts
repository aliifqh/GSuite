import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkUserExists } from "@/lib/googleAdmin";
export const runtime = "nodejs";

// Placeholder mock: always returns available=true for now.
// Nanti dihubungkan ke Google Admin SDK (users.get) untuk cek eksistensi.

const schema = z.object({
  username: z.string().trim().min(3),
  domain: z.string().trim().min(3)
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const username = searchParams.get("username") || "";
  const domain = searchParams.get("domain") || "";

  const parse = schema.safeParse({ username, domain });
  if (!parse.success) {
    return NextResponse.json({ error: "invalid_params" }, { status: 400 });
  }

  const primaryEmail = `${username}@${domain}`;
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;
  const impersonateEmail = process.env.GOOGLE_WORKSPACE_IMPERSONATE_EMAIL;

  if (!clientEmail || !privateKey || !impersonateEmail) {
    // fallback mock if env not ready
    return NextResponse.json({ available: true, mock: true });
  }

  try {
    const exists = await checkUserExists(primaryEmail, {
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, "\n"),
      impersonateEmail
    });
    return NextResponse.json({ available: !exists });
  } catch (e) {
    return NextResponse.json({ error: "check_failed" }, { status: 500 });
  }
}


