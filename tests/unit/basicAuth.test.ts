import { describe, it, expect } from "vitest";
import { checkBasicAuth } from "@/lib/auth/basicAuth";

describe("checkBasicAuth — entorno local", () => {
  const local = { env: "local" as const };

  it("permite acceso si ninguna variable está configurada", () => {
    const r = checkBasicAuth(null, { ...local, user: undefined, password: undefined });
    expect(r.authorized).toBe(true);
    expect(r.reason).toBe("no_auth_configured");
  });

  it("deniega si solo BASIC_AUTH_USER está configurada (configuración incompleta)", () => {
    const r = checkBasicAuth(null, { ...local, user: "admin", password: undefined });
    expect(r.authorized).toBe(false);
    expect(r.reason).toBe("missing_credentials");
  });

  it("deniega si solo BASIC_AUTH_PASSWORD está configurada", () => {
    const r = checkBasicAuth(null, { ...local, user: undefined, password: "secret" });
    expect(r.authorized).toBe(false);
    expect(r.reason).toBe("missing_credentials");
  });

  it("requiere cabecera cuando ambas variables están configuradas", () => {
    const r = checkBasicAuth(null, { ...local, user: "admin", password: "secret" });
    expect(r.authorized).toBe(false);
    expect(r.reason).toBe("invalid_credentials");
  });

  it("acepta credenciales correctas", () => {
    const header = "Basic " + Buffer.from("admin:secret").toString("base64");
    const r = checkBasicAuth(header, { ...local, user: "admin", password: "secret" });
    expect(r.authorized).toBe(true);
  });

  it("rechaza credenciales incorrectas", () => {
    const header = "Basic " + Buffer.from("admin:wrong").toString("base64");
    const r = checkBasicAuth(header, { ...local, user: "admin", password: "secret" });
    expect(r.authorized).toBe(false);
    expect(r.reason).toBe("invalid_credentials");
  });
});

describe("checkBasicAuth — producción", () => {
  const prod = { env: "production" as const };

  it("deniega si falta BASIC_AUTH_USER", () => {
    const r = checkBasicAuth(null, { ...prod, user: undefined, password: "secret" });
    expect(r.authorized).toBe(false);
    expect(r.reason).toBe("missing_credentials");
  });

  it("deniega si falta BASIC_AUTH_PASSWORD", () => {
    const r = checkBasicAuth(null, { ...prod, user: "admin", password: undefined });
    expect(r.authorized).toBe(false);
    expect(r.reason).toBe("missing_credentials");
  });

  it("deniega si ninguna variable está configurada (fail-closed)", () => {
    const r = checkBasicAuth(null, { ...prod, user: undefined, password: undefined });
    expect(r.authorized).toBe(false);
    expect(r.reason).toBe("missing_credentials");
  });

  it("acepta credenciales correctas en producción", () => {
    const header = "Basic " + Buffer.from("admin:secret").toString("base64");
    const r = checkBasicAuth(header, { ...prod, user: "admin", password: "secret" });
    expect(r.authorized).toBe(true);
  });
});
