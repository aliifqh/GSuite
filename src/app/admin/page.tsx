"use client";
import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then(r => r.json());

export default function AdminPage() {
  const { data, isLoading, mutate } = useSWR<{ items: any[] }>("/api/admin/requests", fetcher, { refreshInterval: 5000 });

  return (
    <div className="min-h-screen p-6 bg-white dark:bg-neutral-900">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-semibold mb-4" style={{ color: "#2A6061" }}>Admin - Requests</h1>
        <div className="rounded border overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-100 dark:bg-neutral-800">
              <tr>
                <th className="text-left p-2">Nama</th>
                <th className="text-left p-2">Username</th>
                <th className="text-left p-2">WA</th>
                <th className="text-left p-2">Status</th>
                <th className="text-left p-2">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td className="p-2" colSpan={5}>Loading...</td></tr>
              )}
              {data?.items?.length ? data.items.map((r: any) => (
                <tr key={r.id} className="border-t">
                  <td className="p-2">{r.firstName} {r.lastName}</td>
                  <td className="p-2">{r.username}@{r.domain}</td>
                  <td className="p-2">{r.whatsapp}</td>
                  <td className="p-2">{r.status}</td>
                  <td className="p-2 flex gap-2">
                    <button className="cursor-pointer px-3 py-1 rounded text-white" style={{ background: "#2A6061" }} onClick={async () => {
                      const res = await fetch("/api/admin/accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ firstName: r.firstName, lastName: r.lastName, username: r.username, whatsapp: r.whatsapp }) });
                      if (res.ok) mutate();
                    }}>Accept</button>
                    <button className="cursor-pointer px-3 py-1 rounded text-white bg-red-600" onClick={async () => {
                      const res = await fetch("/api/admin/decline", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: r.username, whatsapp: r.whatsapp }) });
                      if (res.ok) mutate();
                    }}>Decline</button>
                  </td>
                </tr>
              )) : (!isLoading && (
                <tr><td className="p-2" colSpan={5}>Tidak ada data.</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


