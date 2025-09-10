export type DripSenderConfig = {
  apiKey: string;
  baseUrl?: string;
};

export async function sendWhatsApp(cfg: DripSenderConfig, payload: { to: string; message: string }) {
  const base = cfg.baseUrl || "https://api.dripsender.id";
  const res = await fetch(`${base}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`DripSender error: ${res.status} ${text}`);
  }
  return res.json();
}
