import { z } from "zod";

// Notes June keeps for the user, as served by june-backend (`/notes`). Pinned notes go into every chat.

export type Note = {
  id: string;
  content: string;
  tags: string[];
  pinned: boolean;
  created_at: string;
  updated_at: string;
};

export type NoteCreate = Pick<Note, "content" | "tags" | "pinned">;
export type NoteUpdate = Partial<NoteCreate>;
export type NoteFilters = { q?: string; pinned?: boolean };

export const NOTE_MAX_CHARS = 2000;
export const NOTE_MAX_TAGS = 10;
export const TAG_MAX_CHARS = 30;

export const noteFormSchema = z.object({
  content: z.string().trim().min(1, "Write something to keep").max(NOTE_MAX_CHARS, `Use ${NOTE_MAX_CHARS} characters or fewer`),
  tags: z
    .array(z.string().trim().min(1).max(TAG_MAX_CHARS, `Keep tags to ${TAG_MAX_CHARS} characters`))
    .max(NOTE_MAX_TAGS, `Use ${NOTE_MAX_TAGS} tags or fewer`),
  pinned: z.boolean(),
});

export type NoteFormValues = z.infer<typeof noteFormSchema>;

export const noteKeys = {
  all: ["notes"] as const,
  list: (filters: NoteFilters = {}) => [...noteKeys.all, "list", filters] as const,
};
