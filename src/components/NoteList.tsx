"use client";

import type { Note } from "@/lib/notes/types";
import { NoteCard } from "./NoteCard";

interface Props {
  notes: Note[];
  loading: boolean;
  hasFilter: boolean;
  onView: (n: Note) => void;
  onEdit: (n: Note) => void;
  onArchive: (n: Note) => void;
  onDelete: (n: Note) => void;
}

export function NoteList({ notes, loading, hasFilter, onView, onEdit, onArchive, onDelete }: Props) {
  if (loading) {
    return (
      <div className="mt-8 flex justify-center" aria-live="polite" aria-label="Cargando notas">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <div className="mt-8 rounded-lg border border-dashed border-slate-300 p-10 text-center text-slate-500" aria-live="polite">
        {hasFilter
          ? "No se encontraron notas con los filtros aplicados."
          : "No hay notas registradas. Crea tu primera nota."}
      </div>
    );
  }

  return (
    <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
      {notes.map((note) => (
        <li key={note.id}>
          <NoteCard
            note={note}
            onView={onView}
            onEdit={onEdit}
            onArchive={onArchive}
            onDelete={onDelete}
          />
        </li>
      ))}
    </ul>
  );
}
