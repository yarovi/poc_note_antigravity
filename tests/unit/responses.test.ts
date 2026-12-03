import { describe, it, expect } from "vitest";
import {
  validationErrorResponse,
  badRequestResponse,
  notFoundResponse,
  unauthorizedResponse,
  internalErrorResponse,
  noContentResponse,
  okResponse,
  createdResponse,
} from "@/lib/http/responses";

async function parseJson(r: Response) {
  return r.json();
}

describe("responses RFC 9457", () => {
  it("validationErrorResponse — 400 con application/problem+json y errors", async () => {
    const resp = validationErrorResponse("/api/notes", { title: "Obligatorio." });
    expect(resp.status).toBe(400);
    expect(resp.headers.get("Content-Type")).toContain("application/problem+json");
    const body = await parseJson(resp);
    expect(body.type).toBe("about:blank");
    expect(body.status).toBe(400);
    expect(body.errors).toEqual({ title: "Obligatorio." });
    expect(body.instance).toBe("/api/notes");
  });

  it("unauthorizedResponse — 401 con WWW-Authenticate", async () => {
    const resp = unauthorizedResponse("/api/notes");
    expect(resp.status).toBe(401);
    expect(resp.headers.get("WWW-Authenticate")).toContain("Basic realm");
    const body = await parseJson(resp);
    expect(body.type).toBe("about:blank");
    expect(body.status).toBe(401);
  });

  it("notFoundResponse — 404", async () => {
    const resp = notFoundResponse("/api/notes/abc");
    expect(resp.status).toBe(404);
    const body = await parseJson(resp);
    expect(body.type).toBe("about:blank");
    expect(body.status).toBe(404);
  });

  it("internalErrorResponse — 500", async () => {
    const resp = internalErrorResponse("/api/notes");
    expect(resp.status).toBe(500);
  });

  it("noContentResponse — 204 sin cuerpo", async () => {
    const resp = noContentResponse();
    expect(resp.status).toBe(204);
    const text = await resp.text();
    expect(text).toBe("");
  });

  it("okResponse — 200 con JSON", async () => {
    const resp = okResponse({ id: "1" });
    expect(resp.status).toBe(200);
    const body = await parseJson(resp);
    expect(body.id).toBe("1");
  });

  it("createdResponse — 201", async () => {
    const resp = createdResponse({ id: "1" });
    expect(resp.status).toBe(201);
  });

  it("badRequestResponse — 400 sin errors", async () => {
    const resp = badRequestResponse("/api/notes", "JSON inválido");
    expect(resp.status).toBe(400);
    const body = await parseJson(resp);
    expect(body.errors).toBeUndefined();
    expect(body.detail).toBe("JSON inválido");
  });
});
