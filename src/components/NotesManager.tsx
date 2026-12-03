"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Note, NoteCategory, NoteStatus } from "@/lib/notes/types";
import {
  fetchNotes,
  createNote,
  updateNote,
  updateNoteStatus,
  deleteNote,
  ApiError,
} from "@/lib/api/client";
import { NotesToolbar } from "./NotesToolbar";
import { NoteList } from "./NoteList";
import { NoteFormModal } from "./NoteFormModal";
import { NoteDetailModal } from "./NoteDetailModal";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { StatusFeedback } from "./StatusFeedback";

export type ModalState =
  | { type: "none" }
  | { type: "create" }
  | { type: "edit"; note: Note }
  | { type: "detail"; note: Note }
  | { type: "delete"; note: Note };

export function NotesManager() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>({ type: "none" });

  const [filterStatus, setFilterStatus] = useState<NoteStatus>("ACTIVE");
  const [filterCategory, setFilterCategory] = useState<NoteCategory | "">("");
  const [filterQ, setFilterQ] = useState("");

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadNotes = useCallback(
    async (status: NoteStatus, category: NoteCategory | "", q: string) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchNotes({
          status,
          category: category || undefined,
          q: q.trim() || undefined,
        });
        setNotes(data);
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.problem.detail || err.problem.title
            : "Error al cargar las notas.";
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Carga inicial y al cambiar filtros
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void loadNotes(filterStatus, filterCategory, filterQ);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [filterStatus, filterCategory, filterQ, loadNotes]);

  function showFeedback(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  }

  async function handleCreate(input: { title: string; content: string; category: NoteCategory }) {
    const note = await createNote(input);
    showFeedback("Nota creada correctamente.");
    setModal({ type: "none" });
    if (note.status === filterStatus || filterStatus === "ACTIVE") {
      void loadNotes(filterStatus, filterCategory, filterQ);
    }
  }

  async function handleUpdate(id: string, input: { title: string; content: string; category: NoteCategory }) {
    const note = await updateNote(id, input);
    showFeedback("Nota actualizada correctamente.");
    setModal({ type: "none" });
    void loadNotes(filterStatus, filterCategory, filterQ);
    return note;
  }

  async function handleArchive(note: Note) {
    setError(null);
    const targetStatus: NoteStatus = note.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
    try {
      await updateNoteStatus(note.id, targetStatus);
      const action = targetStatus === "ARCHIVED" ? "archivada" : "restaurada";
      showFeedback(`Nota ${action} correctamente.`);
      if (modal.type === "detail") setModal({ type: "none" });
      void loadNotes(filterStatus, filterCategory, filterQ);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.problem.detail || err.problem.title
          : "Error al cambiar el estado de la nota.";
      setError(msg);
    }
  }

  async function handleDelete(note: Note) {
    await deleteNote(note.id);
    showFeedback("Nota eliminada correctamente.");
    setModal({ type: "none" });
    void loadNotes(filterStatus, filterCategory, filterQ);
  }

  const hasActiveFilter = filterQ.trim() !== "" || filterCategory !== "";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Notes Manager</h1>
        <button
          onClick={() => setModal({ type: "create" })}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          + Nueva nota
        </button>
      </div>

      <NotesToolbar
        status={filterStatus}
        category={filterCategory}
        q={filterQ}
        onStatusChange={setFilterStatus}
        onCategoryChange={setFilterCategory}
        onQChange={setFilterQ}
      />

      {feedback && <StatusFeedback type="success" message={feedback} />}
      {error && <StatusFeedback type="error" message={error} />}

      <NoteList
        notes={notes}
        loading={loading}
        hasFilter={hasActiveFilter}
        onView={(n) => setModal({ type: "detail", note: n })}
        onEdit={(n) => setModal({ type: "edit", note: n })}
        onArchive={handleArchive}
        onDelete={(n) => setModal({ type: "delete", note: n })}
      />

      {modal.type === "create" && (
        <NoteFormModal
          onSubmit={handleCreate}
          onClose={() => setModal({ type: "none" })}
        />
      )}

      {modal.type === "edit" && (
        <NoteFormModal
          note={modal.note}
          onSubmit={(input) => handleUpdate(modal.note.id, input)}
          onClose={() => setModal({ type: "none" })}
        />
      )}

      {modal.type === "detail" && (
        <NoteDetailModal
          note={modal.note}
          onClose={() => setModal({ type: "none" })}
          onEdit={() => setModal({ type: "edit", note: modal.note })}
          onArchive={() => handleArchive(modal.note)}
          onDelete={() => setModal({ type: "delete", note: modal.note })}
        />
      )}

      {modal.type === "delete" && (
        <DeleteConfirmModal
          note={modal.note}
          onConfirm={() => handleDelete(modal.note)}
          onClose={() => setModal({ type: "none" })}
        />
      )}
    </div>
  );
}
