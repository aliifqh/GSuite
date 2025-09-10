import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="max-w-xl w-full text-center space-y-6">
        <h1 className="text-3xl font-semibold" style={{ color: "#2A6061" }}>Web Admin GSuite</h1>
        <p className="text-gray-600 dark:text-gray-300">Registrasi akun Google Workspace domain almukmin.sch.id</p>
        <div className="flex items-center justify-center gap-4">
          <Link className="underline" href="/register">Register</Link>
          <Link className="underline" href="/api/auth/signin">Admin Sign In</Link>
        </div>
      </div>
    </div>
  );
}
