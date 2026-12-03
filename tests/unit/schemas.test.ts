import { describe, it, expect } from "vitest";
import {
  createNoteSchema,
  updateNoteSchema,
  updateNoteStatusSchema,
  noteQuerySchema,
  zodIssuesToFieldErrors,
} from "@/lib/notes/schemas";

describe("createNoteSchema", () => {
  it("acepta datos válidos y aplica trim()", () => {
    const result = createNoteSchema.safeParse({
      title: "  Mi nota  ",
      content: "  Contenido  ",
      category: "PERSONAL",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Mi nota");
      expect(result.data.content).toBe("Contenido");
    }
  });

  it("rechaza título vacío", () => {
    const result = createNoteSchema.safeParse({ title: "", content: "x", category: "PERSONAL" });
    expect(result.success).toBe(false);
  });

  it("rechaza título solo espacios (RN-04)", () => {
    const result = createNoteSchema.safeParse({ title: "   ", content: "x", category: "PERSONAL" });
    expect(result.success).toBe(false);
  });

  it("rechaza título mayor a 100 caracteres (RN-02)", () => {
    const result = createNoteSchema.safeParse({
      title: "a".repeat(101),
      content: "x",
      category: "PERSONAL",
    });
    expect(result.success).toBe(false);
  });

  it("acepta título de exactamente 100 caracteres", () => {
    const result = createNoteSchema.safeParse({
      title: "a".repeat(100),
      content: "x",
      category: "PERSONAL",
    });
    expect(result.success).toBe(true);
  });

  it("rechaza contenido mayor a 5000 caracteres (RN-03)", () => {
    const result = createNoteSchema.safeParse({
      title: "titulo",
      content: "a".repeat(5001),
      category: "PERSONAL",
    });
    expect(result.success).toBe(false);
  });

  it("rechaza categoría inválida (RN-05)", () => {
    const result = createNoteSchema.safeParse({
      title: "titulo",
      content: "contenido",
      category: "INVALID",
    });
    expect(result.success).toBe(false);
  });

  it("rechaza campos adicionales (strict)", () => {
    const result = createNoteSchema.safeParse({
      title: "titulo",
      content: "contenido",
      category: "WORK",
      id: "hack",
    });
    expect(result.success).toBe(false);
  });

  it("acepta todas las categorías válidas", () => {
    for (const cat of ["PERSONAL", "WORK", "STUDY", "OTHER"]) {
      const result = createNoteSchema.safeParse({ title: "t", content: "c", category: cat });
      expect(result.success).toBe(true);
    }
  });
});

describe("updateNoteStatusSchema", () => {
  it("acepta ACTIVE y ARCHIVED", () => {
    expect(updateNoteStatusSchema.safeParse({ status: "ACTIVE" }).success).toBe(true);
    expect(updateNoteStatusSchema.safeParse({ status: "ARCHIVED" }).success).toBe(true);
  });

  it("rechaza status inválido", () => {
    expect(updateNoteStatusSchema.safeParse({ status: "DELETED" }).success).toBe(false);
  });

  it("rechaza campos adicionales", () => {
    expect(updateNoteStatusSchema.safeParse({ status: "ACTIVE", extra: true }).success).toBe(false);
  });
});

describe("noteQuerySchema", () => {
  it("acepta query vacía", () => {
    expect(noteQuerySchema.safeParse({}).success).toBe(true);
  });

  it("rechaza status=ALL", () => {
    expect(noteQuerySchema.safeParse({ status: "ALL" }).success).toBe(false);
  });

  it("acepta status=ACTIVE y status=ARCHIVED", () => {
    expect(noteQuerySchema.safeParse({ status: "ACTIVE" }).success).toBe(true);
    expect(noteQuerySchema.safeParse({ status: "ARCHIVED" }).success).toBe(true);
  });

  it("aplica trim a q", () => {
    const r = noteQuerySchema.safeParse({ q: "  hola  " });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.q).toBe("hola");
  });
});

describe("updateNoteSchema y zodIssuesToFieldErrors", () => {
  it("valida actualización con trim y rechaza campos extra", () => {
    const ok = updateNoteSchema.safeParse({
      title: "  Editado  ",
      content: "  Nuevo  ",
      category: "WORK",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.title).toBe("Editado");
      expect(ok.data.content).toBe("Nuevo");
    }

    const bad = updateNoteSchema.safeParse({
      title: "Editado",
      content: "Nuevo",
      category: "WORK",
      createdAt: "2026-01-01",
    });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(zodIssuesToFieldErrors(bad.error.issues)).toEqual({
        createdAt: "Campo no autorizado.",
      });
    }
  });
});
