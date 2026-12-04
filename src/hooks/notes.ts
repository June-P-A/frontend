"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { createNote, deleteNote, listNotes, updateNote } from "@/actions/notes";
import { type Patch, useActionMutation } from "@/hooks/use-action-mutation";
import { errorMessage, unwrap } from "@/lib/api";
import { noteKeys, type Note, type NoteFilters, type NoteUpdate } from "@/lib/notes";

/** `initialData` is only used for the filters it was loaded with (no search, all notes). */
export function useNotes(filters: NoteFilters, initialData?: Note[]) {
  const unfiltered = !filters.q && filters.pinned === undefined;
  return useQuery({
    queryKey: noteKeys.list(filters),
    queryFn: async () => unwrap(await listNotes(filters)),
    initialData: unfiltered ? initialData : undefined,
    placeholderData: keepPreviousData,
  });
}

export const useCreateNote = () =>
  useActionMutation({ action: createNote, invalidate: [noteKeys.all], success: "Note saved" });

export const useUpdateNote = () =>
  useActionMutation({
    action: ({ id, data }: Patch<NoteUpdate>) => updateNote(id, data),
    invalidate: [noteKeys.all],
    success: "Note updated",
  });

export const useDeleteNote = () =>
  useActionMutation({ action: deleteNote, invalidate: [noteKeys.all], success: "Note deleted" });

/** Pin or unpin straight away, and put it back if the backend refuses. */
export function useTogglePin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (note: Note) => unwrap(await updateNote(note.id, { pinned: !note.pinned })),
    onMutate: async (note) => {
      await queryClient.cancelQueries({ queryKey: noteKeys.all });
      const before = queryClient.getQueriesData<Note[]>({ queryKey: noteKeys.all });
      queryClient.setQueriesData<Note[]>({ queryKey: noteKeys.all }, (notes) =>
        notes?.map((item) => (item.id === note.id ? { ...item, pinned: !note.pinned } : item)),
      );
      return { before };
    },
    onError: (error, _note, context) => {
      context?.before.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error(errorMessage(error));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: noteKeys.all }),
  });
}
