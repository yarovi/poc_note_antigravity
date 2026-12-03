/**
 * Pruebas de integración contra Supabase PostgreSQL real.
 * Requiere SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el entorno local.
 * Todos los documentos se identifican con prefijo [TEST-INT] y se eliminan por ID al finalizar.
 */
import { describe, it, expect, afterEach } from "vitest";
import { SupabaseNoteRepository } from "@/lib/notes/repository";

const repo = new SupabaseNoteRepository();
const createdIds: string[] = [];

afterEach(async () => {
  const toDelete = [...createdIds];
  createdIds.length = 0;
  await Promise.all(toDelete.map((id) => repo.delete(id)));
});

describe("SupabaseNoteRepository — integración", () => {
  it("crea y recupera una nota (CA-01, CA-07)", async () => {
    const note = await repo.create({
      title: "[TEST-INT] Nota de integración",
      content: "Contenido de prueba",
      category: "PERSONAL",
    });
    createdIds.push(note.id);

    expect(note.id).toBeTruthy();
    expect(note.status).toBe("ACTIVE");
    expect(note.createdAt).toBeTruthy();

    const found = await repo.findById(note.id);
    expect(found).not.toBeNull();
    expect(found?.title).toBe("[TEST-INT] Nota de integración");
  });

  it("devuelve null para nota inexistente (CA-08)", async () => {
    expect(await repo.findById("id-que-no-existe-test-int")).toBeNull();
    expect(await repo.findById("00000000-0000-0000-0000-000000000000")).toBeNull();
  });

  it("lista notas filtrando por status ACTIVE (CA-05, RF-02)", async () => {
    const n = await repo.create({
      title: "[TEST-INT] Activa",
      content: "c",
      category: "WORK",
    });
    createdIds.push(n.id);

    const notes = await repo.findMany({ status: "ACTIVE" });
    const found = notes.find((x) => x.id === n.id);
    expect(found).toBeDefined();
  });

  it("actualiza una nota preservando createdAt (CA-09, RN-08)", async () => {
    const original = await repo.create({
      title: "[TEST-INT] Original",
      content: "original",
      category: "PERSONAL",
    });
    createdIds.push(original.id);

    await new Promise((r) => setTimeout(r, 50));

    const updated = await repo.update(original.id, {
      title: "[TEST-INT] Actualizada",
      content: "nuevo contenido",
      category: "STUDY",
    });

    expect(updated?.title).toBe("[TEST-INT] Actualizada");
    expect(updated?.createdAt).toBe(original.createdAt);
    expect(updated?.updatedAt).not.toBe(original.updatedAt);
  });

  it("archiva y restaura una nota (CA-19, CA-20)", async () => {
    const note = await repo.create({
      title: "[TEST-INT] Para archivar",
      content: "c",
      category: "STUDY",
    });
    createdIds.push(note.id);

    const archived = await repo.updateStatus(note.id, "ARCHIVED");
    expect(archived?.status).toBe("ARCHIVED");

    const restored = await repo.updateStatus(note.id, "ACTIVE");
    expect(restored?.status).toBe("ACTIVE");
  });

  it("elimina definitivamente una nota (CA-11, RN-10)", async () => {
    const note = await repo.create({
      title: "[TEST-INT] Para eliminar",
      content: "c",
      category: "OTHER",
    });

    const deleted = await repo.delete(note.id);
    expect(deleted).toBe(true);

    const found = await repo.findById(note.id);
    expect(found).toBeNull();
  });

  it("busca por coincidencia parcial en título (CA-13, RN-12)", async () => {
    const note = await repo.create({
      title: "[TEST-INT] BúsquedaÚnica-XQ7",
      content: "contenido normal",
      category: "PERSONAL",
    });
    createdIds.push(note.id);

    const results = await repo.findMany({ status: "ACTIVE", q: "BúsquedaÚnica-XQ7" });
    expect(results.some((n) => n.id === note.id)).toBe(true);
  });

  it("busca por coincidencia en contenido sin distinguir mayúsculas (CA-14, RN-12)", async () => {
    const note = await repo.create({
      title: "[TEST-INT] Contenido test",
      content: "TEXTO-ÚNICO-INTEGRACIÓN-9Z",
      category: "WORK",
    });
    createdIds.push(note.id);

    const results = await repo.findMany({ status: "ACTIVE", q: "texto-único-integración-9z" });
    expect(results.some((n) => n.id === note.id)).toBe(true);
  });
});
