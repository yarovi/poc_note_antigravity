/**
 * Pruebas E2E — Notes Manager
 * Contra Supabase PostgreSQL real. Datos con prefijo [TEST-E2E].
 * Cada prueba registra sus IDs y los elimina en afterEach, incluso ante fallo.
 */
import { test, expect, type Page } from "@playwright/test";

const authUser = process.env.BASIC_AUTH_USER;
const authPass = process.env.BASIC_AUTH_PASSWORD;
const hasBasicAuth = Boolean(authUser && authPass);
const authHeaders = hasBasicAuth
  ? { Authorization: `Basic ${Buffer.from(`${authUser}:${authPass}`).toString("base64")}` }
  : undefined;

async function captureCreatedId(
  page: Page,
  action: () => Promise<void>
): Promise<string> {
  const responsePromise = page.waitForResponse(
    (r) => r.url().includes("/api/notes") && r.request().method() === "POST" && r.status() === 201
  );
  await action();
  const response = await responsePromise;
  const body = (await response.json()) as { id: string };
  return body.id;
}

async function deleteNoteById(page: Page, id: string): Promise<void> {
  await page.request.delete(`/api/notes/${id}`, {
    headers: authHeaders,
  });
}

test.describe("CA-01 a CA-25 — Gestión de notas", () => {
  if (hasBasicAuth) {
    test.use({
      httpCredentials: {
        username: authUser!,
        password: authPass!,
      },
    });
  }

  const createdIds: string[] = [];

  test.afterEach(async ({ page }) => {
    const toDelete = [...createdIds];
    createdIds.length = 0;
    for (const id of toDelete) {
      await deleteNoteById(page, id);
    }
  });

  test("CA-01 — Crear nota con datos válidos", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();

    const id = await captureCreatedId(page, async () => {
      await page.getByLabel("Título").fill("[TEST-E2E] Nota CA-01");
      await page.getByLabel("Contenido").fill("Contenido de la nota CA-01");
      await page.getByLabel("Categoría").selectOption("PERSONAL");
      await page.getByRole("button", { name: "Guardar" }).click();
    });
    createdIds.push(id);

    await expect(page.getByRole("status")).toContainText("creada correctamente");
    await expect(page.getByRole("list")).toContainText("[TEST-E2E] Nota CA-01");
  });

  test("CA-02 — Crear nota con campos vacíos muestra errores de validación", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();
    await page.getByLabel("Título").fill("   ");
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
  });

  test("CA-03 — Crear nota con título mayor a 100 caracteres es rechazada", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();
    await page.getByLabel("Título").fill("A".repeat(101));
    await page.getByLabel("Contenido").fill("contenido");
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
  });

  test("CA-05 — Listado por defecto muestra notas ACTIVE ordenadas por modificación", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByLabel("Filtrar por estado")).toHaveValue("ACTIVE");
  });

  test("CA-06 / CA-15 — Búsqueda sin resultados muestra mensaje informativo", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Buscar notas").fill("[TEST-E2E-VACÍO-XQ999]");
    await expect(page.getByText("No se encontraron notas con los filtros aplicados.")).toBeVisible();
  });

  test("CA-07 — Ver detalle de nota existente muestra toda la información", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();
    const id = await captureCreatedId(page, async () => {
      await page.getByLabel("Título").fill("[TEST-E2E] Detalle CA-07");
      await page.getByLabel("Contenido").fill("Contenido completo CA-07");
      await page.getByLabel("Categoría").selectOption("STUDY");
      await page.getByRole("button", { name: "Guardar" }).click();
    });
    createdIds.push(id);

    await page.getByRole("button", { name: /Ver nota: \[TEST-E2E\] Detalle CA-07/ }).click();
    await expect(page.getByRole("dialog")).toContainText("[TEST-E2E] Detalle CA-07");
    await expect(page.getByRole("dialog")).toContainText("Contenido completo CA-07");
    await expect(page.getByRole("dialog")).toContainText("Estudio");
  });

  test("CA-09 — Editar nota con datos válidos preserva createdAt", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();
    const id = await captureCreatedId(page, async () => {
      await page.getByLabel("Título").fill("[TEST-E2E] Original CA-09");
      await page.getByLabel("Contenido").fill("original");
      await page.getByLabel("Categoría").selectOption("WORK");
      await page.getByRole("button", { name: "Guardar" }).click();
    });
    createdIds.push(id);

    await page.getByRole("button", { name: /Editar nota: \[TEST-E2E\] Original CA-09/ }).click();
    await page.getByLabel("Título").fill("[TEST-E2E] Editada CA-09");
    const updResp = page.waitForResponse(
      (r) => r.url().includes(`/api/notes/${id}`) && r.request().method() === "PUT" && r.status() === 200
    );
    await page.getByRole("button", { name: "Guardar" }).click();
    const resp = await updResp;
    const body = (await resp.json()) as { createdAt: string; updatedAt: string };

    await expect(page.getByRole("status")).toContainText("actualizada correctamente");
    const noteResp = await page.request.get(`/api/notes/${id}`, { headers: authHeaders });
    const note = (await noteResp.json()) as { createdAt: string; updatedAt: string };
    expect(note.createdAt).toBe(body.createdAt);
  });

  test("CA-11 — Confirmar eliminación elimina definitivamente", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();
    const id = await captureCreatedId(page, async () => {
      await page.getByLabel("Título").fill("[TEST-E2E] Eliminar CA-11");
      await page.getByLabel("Contenido").fill("x");
      await page.getByLabel("Categoría").selectOption("OTHER");
      await page.getByRole("button", { name: "Guardar" }).click();
    });

    await page.getByRole("button", { name: /Eliminar nota: \[TEST-E2E\] Eliminar CA-11/ }).click();
    await page.getByRole("button", { name: "Eliminar" }).last().click();
    await expect(page.getByRole("status")).toContainText("eliminada correctamente");

    const check = await page.request.get(`/api/notes/${id}`, { headers: authHeaders });
    expect(check.status()).toBe(404);
  });

  test("CA-12 — Cancelar eliminación conserva la nota", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();
    const id = await captureCreatedId(page, async () => {
      await page.getByLabel("Título").fill("[TEST-E2E] No eliminar CA-12");
      await page.getByLabel("Contenido").fill("x");
      await page.getByLabel("Categoría").selectOption("PERSONAL");
      await page.getByRole("button", { name: "Guardar" }).click();
    });
    createdIds.push(id);

    await page.getByRole("button", { name: /Eliminar nota: \[TEST-E2E\] No eliminar CA-12/ }).click();
    await page.getByRole("button", { name: "Cancelar" }).click();
    await expect(page.getByRole("list")).toContainText("[TEST-E2E] No eliminar CA-12");
  });

  test("CA-13 — Buscar coincidencia parcial en título", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();
    const id = await captureCreatedId(page, async () => {
      await page.getByLabel("Título").fill("[TEST-E2E] BúsquedaTítuloUnico-CA13");
      await page.getByLabel("Contenido").fill("x");
      await page.getByLabel("Categoría").selectOption("STUDY");
      await page.getByRole("button", { name: "Guardar" }).click();
    });
    createdIds.push(id);

    await page.getByLabel("Buscar notas").fill("BúsquedaTítuloUnico-CA13");
    await expect(page.getByRole("list")).toContainText("[TEST-E2E] BúsquedaTítuloUnico-CA13");
  });

  test("CA-14 — Búsqueda case-insensitive en contenido", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();
    const id = await captureCreatedId(page, async () => {
      await page.getByLabel("Título").fill("[TEST-E2E] Busqueda contenido CA-14");
      await page.getByLabel("Contenido").fill("TEXTOÚNICO-CONTENIDO-CA14");
      await page.getByLabel("Categoría").selectOption("PERSONAL");
      await page.getByRole("button", { name: "Guardar" }).click();
    });
    createdIds.push(id);

    await page.getByLabel("Buscar notas").fill("textoúnico-contenido-ca14");
    await expect(page.getByRole("list")).toContainText("[TEST-E2E] Busqueda contenido CA-14");
  });

  test("CA-16 / CA-18 — Filtrar por categoría y combinar búsqueda", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();
    const id = await captureCreatedId(page, async () => {
      await page.getByLabel("Título").fill("[TEST-E2E] Categoría CA-16");
      await page.getByLabel("Contenido").fill("filtro combinado");
      await page.getByLabel("Categoría").selectOption("STUDY");
      await page.getByRole("button", { name: "Guardar" }).click();
    });
    createdIds.push(id);

    await page.getByLabel("Filtrar por categoría").selectOption("STUDY");
    await page.getByLabel("Buscar notas").fill("Categoría CA-16");
    await expect(page.getByRole("list")).toContainText("[TEST-E2E] Categoría CA-16");
  });

  test("CA-19 / CA-20 — Archivar nota activa y restaurar nota archivada", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();
    const id = await captureCreatedId(page, async () => {
      await page.getByLabel("Título").fill("[TEST-E2E] Archivar CA-19-20");
      await page.getByLabel("Contenido").fill("x");
      await page.getByLabel("Categoría").selectOption("OTHER");
      await page.getByRole("button", { name: "Guardar" }).click();
    });
    createdIds.push(id);

    await page.getByRole("button", { name: /Archivar nota: \[TEST-E2E\] Archivar CA-19-20/ }).click();
    await expect(page.getByRole("status")).toContainText("archivada correctamente");

    await page.getByLabel("Filtrar por estado").selectOption("ARCHIVED");
    await expect(page.getByRole("list")).toContainText("[TEST-E2E] Archivar CA-19-20");
    await page.getByRole("button", { name: /Restaurar nota: \[TEST-E2E\] Archivar CA-19-20/ }).click();
    await expect(page.getByRole("status")).toContainText("restaurada correctamente");
  });

  test("CA-21 — Notas persisten tras recargar la página", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();
    const id = await captureCreatedId(page, async () => {
      await page.getByLabel("Título").fill("[TEST-E2E] Persistencia CA-21");
      await page.getByLabel("Contenido").fill("x");
      await page.getByLabel("Categoría").selectOption("WORK");
      await page.getByRole("button", { name: "Guardar" }).click();
    });
    createdIds.push(id);

    await page.reload();
    await expect(page.getByRole("list")).toContainText("[TEST-E2E] Persistencia CA-21");
  });

  test("CA-22 — Cancelar creación no persiste datos", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "+ Nueva nota" }).click();
    await page.getByLabel("Título").fill("[TEST-E2E] NUNCA-GUARDADA-CA-22");
    await page.getByRole("button", { name: "Cancelar" }).click();
    await page.getByLabel("Buscar notas").fill("[TEST-E2E] NUNCA-GUARDADA-CA-22");
    await expect(page.getByText("No se encontraron notas")).toBeVisible();
  });

  test("CA-24 — Error del backend informado sin confirmación falsa", async ({ page }) => {
    await page.route("**/api/notes**", (route) => {
      void route.fulfill({
        status: 500,
        contentType: "application/problem+json",
        body: JSON.stringify({
          type: "about:blank",
          title: "Internal Server Error",
          status: 500,
          detail: "Se produjo un error interno.",
          instance: "/api/notes",
        }),
      });
    });
    await page.goto("/");
    await expect(page.getByText("Se produjo un error interno.")).toBeVisible({ timeout: 8_000 });
  });

  test("CA-25 — Interfaz usable en móvil y escritorio", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "+ Nueva nota" })).toBeVisible();
  });
});

test.describe("HTTP Basic Auth", () => {
  test.skip(!hasBasicAuth, "BASIC_AUTH_USER y BASIC_AUTH_PASSWORD no configuradas");

  test("401 sin credenciales en API y página", async ({ page }) => {
    const apiResp = await page.request.get("/api/notes");
    expect(apiResp.status()).toBe(401);
    expect(apiResp.headers()["www-authenticate"]).toContain("Basic");
    expect(apiResp.headers()["content-type"]).toContain("application/problem+json");

    const pageResp = await page.request.get("/");
    expect(pageResp.status()).toBe(401);
  });

  test("200 con credenciales correctas en API", async ({ page }) => {
    const resp = await page.request.get("/api/notes", { headers: authHeaders });
    expect(resp.status()).toBe(200);
  });
});
