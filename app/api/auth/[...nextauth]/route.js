import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";

const secret = (process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET)?.trim();
const googleClientId = (process.env.GOOGLE_CLIENT_ID ?? "").trim();
const googleClientSecret = (process.env.GOOGLE_CLIENT_SECRET ?? "").trim();

if (process.env.NODE_ENV === "production") {
  const missing = [
    !secret && "NEXTAUTH_SECRET",
    !googleClientId && "GOOGLE_CLIENT_ID",
    !googleClientSecret && "GOOGLE_CLIENT_SECRET",
  ].filter(Boolean);

  if (missing.length > 0) {
    console.error(
      `[NextAuth] Missing required production environment variable(s): ${missing.join(", ")}`
    );
  }
}

const authOptions = {
  providers: [
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    }),
  ],
  secret,
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
