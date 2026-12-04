"use server";

import { backendFetch, toResult } from "@/lib/api/api.server";
import type { ActionResult } from "@/lib/api";
import type { Note, NoteCreate, NoteFilters, NoteUpdate } from "@/lib/notes";

const path = (id: string) => `/notes/${encodeURIComponent(id)}`;

/** With `q` the backend searches every note and ignores `pinned`. */
export async function listNotes(filters: NoteFilters = {}): Promise<ActionResult<Note[]>> {
  return toResult(() => backendFetch<Note[]>("/notes", { query: { q: filters.q, pinned: filters.pinned, limit: 100 } }));
}

export async function createNote(data: NoteCreate): Promise<ActionResult<Note>> {
  return toResult(() => backendFetch<Note>("/notes", { method: "POST", body: data }));
}

export async function updateNote(id: string, data: NoteUpdate): Promise<ActionResult<Note>> {
  return toResult(() => backendFetch<Note>(path(id), { method: "PATCH", body: data }));
}

export async function deleteNote(id: string): Promise<ActionResult<void>> {
  return toResult(() => backendFetch<void>(path(id), { method: "DELETE" }));
}
