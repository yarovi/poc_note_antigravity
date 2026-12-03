import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { InMemoryNoteRepository } from "@/lib/notes/repository.mock";

const mockRepo = new InMemoryNoteRepository();

vi.mock("@/lib/notes/repository", () => ({
  SupabaseNoteRepository: class {
    create = mockRepo.create.bind(mockRepo);
    findMany = mockRepo.findMany.bind(mockRepo);
    findById = mockRepo.findById.bind(mockRepo);
    update = mockRepo.update.bind(mockRepo);
    updateStatus = mockRepo.updateStatus.bind(mockRepo);
    delete = mockRepo.delete.bind(mockRepo);
  },
}));

import { GET, POST } from "@/app/api/notes/route";
import { GET as GET_BY_ID, PUT, DELETE } from "@/app/api/notes/[id]/route";
import { PATCH } from "@/app/api/notes/[id]/status/route";

function makeRequest(
  url: string,
  init?: ConstructorParameters<typeof NextRequest>[1]
): NextRequest {
  return new NextRequest(new URL(url, "http://localhost:3000"), init);
}

beforeEach(() => {
  mockRepo.reset();
  delete process.env.BASIC_AUTH_USER;
  delete process.env.BASIC_AUTH_PASSWORD;
});

describe("Route Handlers /api/notes", () => {
  it("POST /api/notes crea nota y devuelve 201", async () => {
    const req = makeRequest("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "  Nota 1  ", content: "  Contenido  ", category: "PERSONAL" }),
    });

    const resp = await POST(req);
    expect(resp.status).toBe(201);
    const body = await resp.json();
    expect(body.title).toBe("Nota 1");
    expect(body.content).toBe("Contenido");
    expect(body.status).toBe("ACTIVE");
  });

  it("POST /api/notes rechaza campos no autorizados con 400 RFC 9457", async () => {
    const req = makeRequest("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Nota", content: "Cont", category: "WORK", status: "ARCHIVED" }),
    });

    const resp = await POST(req);
    expect(resp.status).toBe(400);
    expect(resp.headers.get("Content-Type")).toContain("application/problem+json");
    const body = await resp.json();
    expect(body.type).toBe("about:blank");
    expect(body.status).toBe(400);
    expect(body.errors).toEqual({ status: "Campo no autorizado." });
  });

  it("POST /api/notes rechaza JSON inválido con 400 RFC 9457", async () => {
    const req = makeRequest("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });

    const resp = await POST(req);
    expect(resp.status).toBe(400);
    expect(resp.headers.get("Content-Type")).toContain("application/problem+json");
  });

  it("GET /api/notes devuelve Note[] directamente y filtra ACTIVE por defecto", async () => {
    const n1 = await mockRepo.create({ title: "Activa", content: "c1", category: "PERSONAL" });
    const n2 = await mockRepo.create({ title: "Archivada", content: "c2", category: "WORK" });
    await mockRepo.updateStatus(n2.id, "ARCHIVED");

    const resp = await GET(makeRequest("/api/notes"));
    expect(resp.status).toBe(200);
    const body = await resp.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(1);
    expect(body[0].id).toBe(n1.id);
  });

  it("GET /api/notes rechaza status inválido (ej. ALL) con 400 RFC 9457", async () => {
    const resp = await GET(makeRequest("/api/notes?status=ALL"));
    expect(resp.status).toBe(400);
    const body = await resp.json();
    expect(body.errors?.status).toBeDefined();
  });

  it("GET /api/notes/[id] devuelve 200 o 404 RFC 9457", async () => {
    const created = await mockRepo.create({ title: "Detalle", content: "c", category: "STUDY" });

    const ok = await GET_BY_ID(makeRequest(`/api/notes/${created.id}`), {
      params: Promise.resolve({ id: created.id }),
    });
    expect(ok.status).toBe(200);

    const missing = await GET_BY_ID(makeRequest("/api/notes/no-existe"), {
      params: Promise.resolve({ id: "no-existe" }),
    });
    expect(missing.status).toBe(404);
    expect(missing.headers.get("Content-Type")).toContain("application/problem+json");
  });

  it("PUT /api/notes/[id] actualiza campos permitidos y rechaza campos extra", async () => {
    const created = await mockRepo.create({ title: "Orig", content: "c", category: "PERSONAL" });

    const bad = await PUT(
      makeRequest(`/api/notes/${created.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New", content: "c2", category: "WORK", createdAt: "2020" }),
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(bad.status).toBe(400);

    const ok = await PUT(
      makeRequest(`/api/notes/${created.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "  New  ", content: "c2", category: "WORK" }),
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(ok.status).toBe(200);
    const body = await ok.json();
    expect(body.title).toBe("New");
    expect(body.createdAt).toBe(created.createdAt);
  });

  it("PATCH /api/notes/[id]/status cambia estado y es idempotente sin alterar updatedAt", async () => {
    const created = await mockRepo.create({ title: "Estado", content: "c", category: "OTHER" });

    const same = await PATCH(
      makeRequest(`/api/notes/${created.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ACTIVE" }),
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(same.status).toBe(200);
    const sameBody = await same.json();
    expect(sameBody.updatedAt).toBe(created.updatedAt);

    await new Promise((r) => setTimeout(r, 5));
    const archived = await PATCH(
      makeRequest(`/api/notes/${created.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ARCHIVED" }),
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(archived.status).toBe(200);
    const archBody = await archived.json();
    expect(archBody.status).toBe("ARCHIVED");
    expect(archBody.updatedAt).not.toBe(created.updatedAt);
  });

  it("DELETE /api/notes/[id] devuelve 204 sin cuerpo y 404 si no existe", async () => {
    const created = await mockRepo.create({ title: "Del", content: "c", category: "OTHER" });

    const ok = await DELETE(makeRequest(`/api/notes/${created.id}`, { method: "DELETE" }), {
      params: Promise.resolve({ id: created.id }),
    });
    expect(ok.status).toBe(204);
    expect(await ok.text()).toBe("");

    const missing = await DELETE(makeRequest(`/api/notes/${created.id}`, { method: "DELETE" }), {
      params: Promise.resolve({ id: created.id }),
    });
    expect(missing.status).toBe(404);
  });

  it("responde 401 RFC 9457 con WWW-Authenticate cuando Basic Auth está activo y falta cabecera", async () => {
    process.env.BASIC_AUTH_USER = "tester";
    process.env.BASIC_AUTH_PASSWORD = "secret";

    const resp = await GET(makeRequest("/api/notes"));
    expect(resp.status).toBe(401);
    expect(resp.headers.get("WWW-Authenticate")).toContain("Basic");
    expect(resp.headers.get("Content-Type")).toContain("application/problem+json");
  });
});
