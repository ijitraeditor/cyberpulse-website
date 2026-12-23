import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { verifyCredentials } from "@/db/queries/users";
import { clientIp } from "@/lib/client-ip";
import { rateLimit } from "@/lib/rate-limit";

const credentialsSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
});

/** `code` tells the login action which message to show. */
class RateLimitedSignin extends CredentialsSignin {
  code = "rate_limited";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Hostinger serves the app behind its own proxy; without this Auth.js rejects the
  // request host (UntrustedHost) and every /api/auth call returns 500.
  trustHost: true,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/admin/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      // Every password check passes through here, whether it comes from the login
      // form or a direct POST to /api/auth/callback/credentials.
      async authorize(raw, request) {
        if (!rateLimit(`login:${clientIp(request.headers)}`, 10, 15 * 60 * 1000).allowed) {
          throw new RateLimitedSignin();
        }
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        return verifyCredentials(parsed.data.email, parsed.data.password);
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
        token.role = (user as { role: "admin" | "editor" }).role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.uid as string;
      session.user.role = token.role as "admin" | "editor";
      return session;
    },
  },
});
