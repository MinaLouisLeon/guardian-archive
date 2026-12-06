import { NextResponse, type NextRequest } from "next/server";
import { DEMO, DEMO_HIDDEN } from "@/demo";

/** While the client demo is on (src/demo.ts), the pages after the dome are hidden: back to the start. */
export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (DEMO && DEMO_HIDDEN.some((p) => path === p || path.startsWith(`${p}/`))) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

// Only the hidden pages run through the proxy: assets, scenes and the start/dome pages never do.
export const config = {
  matcher: ["/meet/:path*", "/city/:path*", "/archive/:path*", "/memory/:path*", "/ending/:path*", "/debug/:path*"],
};
