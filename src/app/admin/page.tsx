import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Link from "next/link";
import AdminTable from "./table";

export default async function AdminPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return (
      <div className="min-h-screen p-6 bg-white dark:bg-neutral-900">
        <div className="max-w-xl mx-auto text-center">
          <h1 className="text-2xl font-semibold mb-4" style={{ color: "#2A6061" }}>Admin</h1>
          <p className="mb-4">Silakan sign in sebagai admin.</p>
          <Link className="underline" href="/api/auth/signin">Sign in</Link>
        </div>
      </div>
    );
  }
  return <AdminTable />;
}

