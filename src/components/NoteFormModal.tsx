"use client";

import { useEffect, useRef, useState } from "react";
import type { Note, NoteCategory } from "@/lib/notes/types";
import { NOTE_CATEGORIES } from "@/lib/notes/constants";
import { ApiError } from "@/lib/api/client";
import { StatusFeedback } from "./StatusFeedback";

const CATEGORY_LABELS: Record<NoteCategory, string> = {
  PERSONAL: "Personal",
  WORK: "Trabajo",
  STUDY: "Estudio",
  OTHER: "Otros",
};

interface Props {
  note?: Note;
  onSubmit: (input: { title: string; content: string; category: NoteCategory }) => Promise<unknown>;
  onClose: () => void;
}

export function NoteFormModal({ note, onSubmit, onClose }: Props) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [category, setCategory] = useState<NoteCategory>(note?.category ?? "PERSONAL");
  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const titleRef = useRef<HTMLInputElement>(null);

  const isEditing = note !== undefined;

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setGeneralError(null);
    setFieldErrors({});
    setSubmitting(true);
    try {
      await onSubmit({ title, content, category });
    } catch (err) {
      if (err instanceof ApiError && err.problem.errors) {
        const knownFields = new Set(["title", "content", "category"]);
        const mapped: Record<string, string> = {};
        const extraMessages: string[] = [];
        for (const [k, v] of Object.entries(err.problem.errors)) {
          if (knownFields.has(k)) {
            mapped[k] = v;
          } else {
            extraMessages.push(v);
          }
        }
        setFieldErrors(mapped);
        if (extraMessages.length > 0 || Object.keys(mapped).length === 0) {
          setGeneralError(err.problem.detail || extraMessages.join(" ") || err.problem.title);
        }
      } else if (err instanceof ApiError) {
        setGeneralError(err.problem.detail || err.problem.title);
      } else {
        setGeneralError("Error inesperado. Intenta de nuevo.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 id="modal-title" className="text-lg font-semibold">
            {isEditing ? "Editar nota" : "Nueva nota"}
          </h2>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded p-1 text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="px-6 py-4 space-y-4">
          {generalError && <StatusFeedback type="error" message={generalError} />}

          <div>
            <label htmlFor="note-title" className="mb-1 block text-sm font-medium text-slate-700">
              Título <span aria-hidden="true" className="text-red-500">*</span>
            </label>
            <input
              id="note-title"
              ref={titleRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={submitting}
              aria-describedby={fieldErrors.title ? "title-error" : undefined}
              aria-invalid={!!fieldErrors.title}
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                fieldErrors.title ? "border-red-400" : "border-slate-300"
              }`}
            />
            {fieldErrors.title && (
              <p id="title-error" role="alert" className="mt-1 text-xs text-red-600">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="note-content" className="mb-1 block text-sm font-medium text-slate-700">
              Contenido <span aria-hidden="true" className="text-red-500">*</span>
            </label>
            <textarea
              id="note-content"
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={submitting}
              aria-describedby={fieldErrors.content ? "content-error" : undefined}
              aria-invalid={!!fieldErrors.content}
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                fieldErrors.content ? "border-red-400" : "border-slate-300"
              }`}
            />
            {fieldErrors.content && (
              <p id="content-error" role="alert" className="mt-1 text-xs text-red-600">
                {fieldErrors.content}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="note-category" className="mb-1 block text-sm font-medium text-slate-700">
              Categoría <span aria-hidden="true" className="text-red-500">*</span>
            </label>
            <select
              id="note-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as NoteCategory)}
              disabled={submitting}
              aria-describedby={fieldErrors.category ? "category-error" : undefined}
              aria-invalid={!!fieldErrors.category}
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                fieldErrors.category ? "border-red-400" : "border-slate-300"
              }`}
            >
              {NOTE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
            {fieldErrors.category && (
              <p id="category-error" role="alert" className="mt-1 text-xs text-red-600">
                {fieldErrors.category}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {submitting ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
