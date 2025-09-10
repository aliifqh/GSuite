import { NextAuthOptions } from "next-auth";
import type { User } from "next-auth";
import Credentials from "next-auth/providers/credentials";

export const authOptions: NextAuthOptions = {
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        const adminEmail = process.env.ADMIN_EMAIL || "";
        const adminPassword = process.env.ADMIN_PASSWORD || "";
        if (!credentials?.email || !credentials?.password) return null;
        if (credentials.email === adminEmail && credentials.password === adminPassword) {
          return { id: "admin", name: "Admin", email: adminEmail } satisfies User;
        }
        return null;
      }
    })
  ],
  session: { strategy: "jwt" },
  pages: {},
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.email = user.email;
        token.name = user.name;
        token.role = "admin";
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user = {
          ...(session.user ?? {}),
          name: token.name as string | null,
          email: token.email as string | null,
        };
      }
      return session;
    }
  },
  secret: process.env.NEXTAUTH_SECRET,
};

