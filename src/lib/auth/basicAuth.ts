import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { unauthorizedResponse } from "@/lib/http/responses";

export type AuthEnvironment = "local" | "production";

export interface AuthConfig {
  user: string | undefined;
  password: string | undefined;
  env: AuthEnvironment;
}

export interface AuthResult {
  authorized: boolean;
  reason?: "missing_credentials" | "invalid_credentials" | "no_auth_configured";
}

function safeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) {
    timingSafeEqual(Buffer.from(a), Buffer.from(a));
    return false;
  }
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/**
 * Verifica las credenciales HTTP Basic Auth.
 *
 * Lógica:
 * - local: si BASIC_AUTH_USER y BASIC_AUTH_PASSWORD NO están configuradas → permite acceso.
 *          si SOLO UNA está configurada → deniega (configuración incompleta).
 *          si ambas están configuradas → valida la cabecera Authorization.
 * - production: si falta cualquiera → deniega siempre (fail-closed).
 */
export function checkBasicAuth(authHeader: string | null, config: AuthConfig): AuthResult {
  const { user, password, env } = config;

  const hasUser = user !== undefined && user.trim() !== "";
  const hasPassword = password !== undefined && password.trim() !== "";
  const bothConfigured = hasUser && hasPassword;
  const neitherConfigured = !hasUser && !hasPassword;

  if (env === "production") {
    if (!bothConfigured) {
      return { authorized: false, reason: "missing_credentials" };
    }
  } else {
    if (neitherConfigured) {
      return { authorized: true, reason: "no_auth_configured" };
    }
    if (!bothConfigured) {
      return { authorized: false, reason: "missing_credentials" };
    }
  }

  if (!authHeader || !authHeader.startsWith("Basic ")) {
    return { authorized: false, reason: "invalid_credentials" };
  }

  let decoded: string;
  try {
    decoded = Buffer.from(authHeader.slice(6), "base64").toString("utf8");
  } catch {
    return { authorized: false, reason: "invalid_credentials" };
  }

  const colonIdx = decoded.indexOf(":");
  if (colonIdx === -1) {
    return { authorized: false, reason: "invalid_credentials" };
  }

  const incomingUser = decoded.slice(0, colonIdx);
  const incomingPassword = decoded.slice(colonIdx + 1);

  const userMatch = safeCompare(incomingUser, user!);
  const passMatch = safeCompare(incomingPassword, password!);

  if (userMatch && passMatch) {
    return { authorized: true };
  }

  return { authorized: false, reason: "invalid_credentials" };
}

/**
 * Obtiene la configuración de autenticación desde variables de entorno.
 */
export function getAuthConfig(): AuthConfig {
  return {
    user: process.env.BASIC_AUTH_USER,
    password: process.env.BASIC_AUTH_PASSWORD,
    env: process.env.NODE_ENV === "production" ? "production" : "local",
  };
}

/**
 * Función de autenticación compartida entre src/proxy.ts y los Route Handlers.
 */
export function requireBasicAuth(req: NextRequest): NextResponse | null {
  const result = checkBasicAuth(req.headers.get("authorization"), getAuthConfig());
  if (result.authorized) return null;

  if (req.nextUrl.pathname.startsWith("/api/")) {
    return unauthorizedResponse(req.nextUrl.pathname);
  }

  return new NextResponse("Autenticación requerida.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Notes Manager"',
    },
  });
}
