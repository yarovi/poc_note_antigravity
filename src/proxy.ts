import { NextRequest, NextResponse } from "next/server";
import { requireBasicAuth } from "@/lib/auth/basicAuth";

export function proxy(req: NextRequest) {
  const response = requireBasicAuth(req);
  if (response) return response;
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
