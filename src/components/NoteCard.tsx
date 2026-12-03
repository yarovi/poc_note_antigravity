"use client";

import type { Note } from "@/lib/notes/types";

const CATEGORY_LABELS: Record<string, string> = {
  PERSONAL: "Personal",
  WORK: "Trabajo",
  STUDY: "Estudio",
  OTHER: "Otros",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("es", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

interface Props {
  note: Note;
  onView: (n: Note) => void;
  onEdit: (n: Note) => void;
  onArchive: (n: Note) => void;
  onDelete: (n: Note) => void;
}

export function NoteCard({ note, onView, onEdit, onArchive, onDelete }: Props) {
  const excerpt = note.content.length > 120 ? note.content.slice(0, 117) + "…" : note.content;

  return (
    <article className="flex h-full flex-col rounded-lg border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="mb-2 flex items-start justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 line-clamp-2 flex-1">{note.title}</h2>
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
          {CATEGORY_LABELS[note.category] ?? note.category}
        </span>
      </div>

      <p className="mb-3 flex-1 text-sm text-slate-600 line-clamp-3">{excerpt}</p>

      <p className="mb-3 text-xs text-slate-400">
        Modificada: {formatDate(note.updatedAt)}
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onView(note)}
          aria-label={`Ver nota: ${note.title}`}
          className="rounded px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          Ver
        </button>
        <button
          onClick={() => onEdit(note)}
          aria-label={`Editar nota: ${note.title}`}
          className="rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400"
        >
          Editar
        </button>
        <button
          onClick={() => onArchive(note)}
          aria-label={note.status === "ACTIVE" ? `Archivar nota: ${note.title}` : `Restaurar nota: ${note.title}`}
          className="rounded px-2 py-1 text-xs text-amber-600 hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-400"
        >
          {note.status === "ACTIVE" ? "Archivar" : "Restaurar"}
        </button>
        <button
          onClick={() => onDelete(note)}
          aria-label={`Eliminar nota: ${note.title}`}
          className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-400"
        >
          Eliminar
        </button>
      </div>
    </article>
  );
}
