"use client";
import { useEffect, useMemo, useState } from "react";

const PRIMARY = "#2A6061";
const ACCENT = "#70CACB";
const DOMAIN = process.env.NEXT_PUBLIC_ALLOWED_DOMAIN || "almukmin.sch.id";

export default function RegisterPage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [loading, setLoading] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  // simple math captcha
  const [a, b] = useMemo(() => {
    const x = Math.floor(Math.random() * 5) + 1;
    const y = Math.floor(Math.random() * 5) + 1;
    return [x, y];
  }, []);
  const [ans, setAns] = useState("");

  // debounce username check
  useEffect(() => {
    if (!username) {
      setAvailable(null);
      return;
    }
    const id = setTimeout(async () => {
      try {
        const res = await fetch(`/api/username-check?username=${encodeURIComponent(username)}&domain=${encodeURIComponent(DOMAIN)}`);
        const data = await res.json();
        setAvailable(Boolean(data?.available));
      } catch (_) {
        setAvailable(null);
      }
    }, 400);
    return () => clearTimeout(id);
  }, [username]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/public/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName, lastName, username, whatsapp,
          captcha: { a, b, ans: Number(ans) }
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "failed");
      setMsg("Request terkirim. Kamu akan dihubungi via WhatsApp setelah diverifikasi admin.");
      setFirstName(""); setLastName(""); setUsername(""); setWhatsapp(""); setAns("");
      setAvailable(null);
    } catch (err: any) {
      setMsg(`Gagal: ${err.message || "unknown"}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-white dark:bg-neutral-900">
      <div className="w-full max-w-xl rounded-xl shadow-lg p-6" style={{ borderColor: PRIMARY, borderWidth: 1 }}>
        <h1 className="text-2xl font-semibold mb-1" style={{ color: PRIMARY }}>Registrasi Akun</h1>
        <p className="text-sm mb-6 text-gray-600 dark:text-gray-300">Domain: <span className="font-mono">@{DOMAIN}</span></p>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Nama Depan</label>
            <input value={firstName} onChange={e=>setFirstName(e.target.value)} className="w-full border rounded px-3 py-2 bg-white dark:bg-neutral-800 focus:outline-none" required />
          </div>
          <div>
            <label className="block text-sm mb-1">Nama Belakang</label>
            <input value={lastName} onChange={e=>setLastName(e.target.value)} className="w-full border rounded px-3 py-2 bg-white dark:bg-neutral-800 focus:outline-none" required />
          </div>
          <div>
            <label className="block text-sm mb-1">Username</label>
            <div className="flex items-center gap-2">
              <input value={username} onChange={e=>setUsername(e.target.value.toLowerCase())} className="flex-1 border rounded px-3 py-2 bg-white dark:bg-neutral-800 focus:outline-none" placeholder="mis. budi.santoso" required />
              <span className="text-sm text-gray-600 dark:text-gray-300">@{DOMAIN}</span>
            </div>
            {available === true && <p className="text-green-600 text-sm mt-1">Username tersedia</p>}
            {available === false && <p className="text-red-600 text-sm mt-1">Username sudah dipakai</p>}
          </div>
          <div>
            <label className="block text-sm mb-1">Nomor WhatsApp</label>
            <input value={whatsapp} onChange={e=>setWhatsapp(e.target.value)} className="w-full border rounded px-3 py-2 bg-white dark:bg-neutral-800 focus:outline-none" placeholder="contoh: 08xxxxxxxxxx" required />
            <p className="text-xs text-gray-500 mt-1">Akan dinormalisasi ke 62 saat pengiriman.</p>
          </div>
          <div>
            <label className="block text-sm mb-1">Captcha</label>
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 rounded" style={{ background: ACCENT, color: "#003" }}>{a} + {b} =</span>
              <input value={ans} onChange={e=>setAns(e.target.value)} className="w-24 border rounded px-3 py-2 bg-white dark:bg-neutral-800 focus:outline-none" required />
            </div>
          </div>
          <button type="submit" disabled={loading} className="cursor-pointer w-full py-2 rounded font-medium text-white" style={{ background: PRIMARY }}>
            {loading ? "Mengirim..." : "Kirim Request"}
          </button>
          {msg && <p className="text-sm mt-2" style={{ color: PRIMARY }}>{msg}</p>}
        </form>
      </div>
    </div>
  );
}


