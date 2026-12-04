"use client";

import { NotebookPenIcon, PinIcon, PlusIcon, SearchIcon, SearchXIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState, NoteCard, QueryErrorBanner, SectionHeader } from "@/components/molecules";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Skeleton,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { useDeleteNote, useNotes, useTogglePin } from "@/hooks/notes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { Note } from "@/lib/notes";
import { NoteFormDialog } from "../NoteFormDialog";

type Show = "all" | "pinned";

export function NotesView({ initial }: Readonly<{ initial: Note[] }>) {
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<Show>("all");
  const [tag, setTag] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ note?: Note } | null>(null);
  const [doomed, setDoomed] = useState<Note | null>(null);

  const q = useDebouncedValue(search.trim());
  // Searching covers every note: the backend ignores `pinned` with a search.
  const notes = useNotes(q ? { q } : { pinned: show === "pinned" ? true : undefined }, initial);
  const togglePin = useTogglePin();
  const remove = useDeleteNote();

  const visible = useMemo(() => {
    const list = notes.data ?? [];
    const tagged = tag ? list.filter((note) => note.tags.includes(tag)) : list;
    // Pinned first, then the most recently changed.
    return [...tagged].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated_at.localeCompare(a.updated_at));
  }, [notes.data, tag]);

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const note of notes.data ?? []) for (const item of note.tags) counts.set(item, (counts.get(item) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12);
  }, [notes.data]);

  const pinnedCount = (notes.data ?? []).filter((note) => note.pinned).length;
  const filtering = Boolean(q || tag || show === "pinned");

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        as="h1"
        title="Notes"
        description="What June remembers for you. Pinned notes are given to June in every chat."
        action={
          <Button onClick={() => setEditing({})}>
            <PlusIcon data-icon="inline-start" /> New note
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <InputGroup className="sm:max-w-sm">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search notes and tags…"
            aria-label="Search notes"
          />
          {search && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Clear search" onClick={() => setSearch("")}>
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <Tabs value={q ? "all" : show} onValueChange={(value) => setShow(value as Show)}>
          <TabsList>
            <TabsTrigger value="all" disabled={!!q}>
              All
            </TabsTrigger>
            <TabsTrigger value="pinned" disabled={!!q}>
              <PinIcon /> Pinned
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {q && <p className="text-xs text-muted-foreground">Searching all notes.</p>}
      </div>

      {tags.length > 0 && (
        <div className="-mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by tag">
          {tags.map(([name, count]) => (
            <Badge key={name} variant={tag === name ? "default" : "outline"} asChild>
              <button type="button" aria-pressed={tag === name} onClick={() => setTag(tag === name ? null : name)}>
                #{name}
                <span className="opacity-60">{count}</span>
              </button>
            </Badge>
          ))}
          {tag && (
            <Button variant="ghost" size="xs" onClick={() => setTag(null)}>
              Clear
            </Button>
          )}
        </div>
      )}

      <QueryErrorBanner queries={[notes]} title="Couldn't load your notes" />

      {notes.isPending ? (
        <NotesSkeleton />
      ) : visible.length === 0 ? (
        filtering ? (
          <EmptyState icon={SearchXIcon} title="No notes match" description="Try other words, or clear the filters." />
        ) : (
          <EmptyState
            icon={NotebookPenIcon}
            title="No notes yet"
            description="Tell June “remember …” in chat, or add a note here."
            action={
              <Button variant="outline" onClick={() => setEditing({})}>
                <PlusIcon data-icon="inline-start" /> New note
              </Button>
            }
          />
        )
      ) : (
        <>
          {!filtering && pinnedCount > 0 && (
            <p className="-mb-3 text-xs text-muted-foreground">
              {pinnedCount} pinned {pinnedCount === 1 ? "note" : "notes"} June always keeps in mind
            </p>
          )}
          <div
            className="grid grid-cols-1 gap-3 transition-opacity sm:grid-cols-2 xl:grid-cols-3 data-[stale=true]:opacity-60"
            data-stale={notes.isPlaceholderData}
          >
            {visible.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onTogglePin={() => togglePin.mutate(note)}
                onEdit={() => setEditing({ note })}
                onDelete={() => setDoomed(note)}
                onTag={setTag}
              />
            ))}
          </div>
        </>
      )}

      <NoteFormDialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} note={editing?.note} />

      <AlertDialog open={doomed !== null} onOpenChange={(open) => !open && !remove.isPending && setDoomed(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this note?</AlertDialogTitle>
            <AlertDialogDescription className="line-clamp-4">
              June will forget “{doomed?.content}”. This can&rsquo;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (doomed) remove.mutate(doomed.id, { onSuccess: () => setDoomed(null) });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function NotesSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-40 rounded-xl" />
      ))}
    </div>
  );
}
