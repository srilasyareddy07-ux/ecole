export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    "/home/:path*",
    "/onboarding/:path*",
    "/subjects/:path*",
    "/classroom/:path*",
    "/evaluate/:path*",
    "/progress/:path*",
    "/settings/:path*",
  ],
};
