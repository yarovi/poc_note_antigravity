"use client";

import { useEffect } from "react";
import type { Note } from "@/lib/notes/types";

const CATEGORY_LABELS: Record<string, string> = {
  PERSONAL: "Personal",
  WORK: "Trabajo",
  STUDY: "Estudio",
  OTHER: "Otros",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("es", { dateStyle: "long", timeStyle: "short" });
}

interface Props {
  note: Note;
  onClose: () => void;
  onEdit: () => void;
  onArchive: () => void;
  onDelete: () => void;
}

export function NoteDetailModal({ note, onClose, onEdit, onArchive, onDelete }: Props) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b px-6 py-4 gap-4">
          <h2 id="detail-title" className="text-lg font-semibold text-slate-900">
            {note.title}
          </h2>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="shrink-0 rounded p-1 text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            ✕
          </button>
        </div>

        <div className="px-6 py-4 space-y-4">
          <div className="flex flex-wrap gap-2 text-xs text-slate-500">
            <span className="rounded-full bg-slate-100 px-2 py-0.5">
              {CATEGORY_LABELS[note.category] ?? note.category}
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5">
              {note.status === "ACTIVE" ? "Activa" : "Archivada"}
            </span>
          </div>

          <p className="whitespace-pre-wrap text-sm text-slate-700">{note.content}</p>

          <div className="text-xs text-slate-400 space-y-1">
            <p>Creada: {formatDate(note.createdAt)}</p>
            <p>Modificada: {formatDate(note.updatedAt)}</p>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t px-6 py-4">
          <button
            onClick={onEdit}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            Editar
          </button>
          <button
            onClick={onArchive}
            className="rounded-lg border border-amber-300 px-3 py-1.5 text-sm text-amber-700 hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-400"
          >
            {note.status === "ACTIVE" ? "Archivar" : "Restaurar"}
          </button>
          <button
            onClick={onDelete}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
}
