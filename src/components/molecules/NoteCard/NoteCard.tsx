"use client";

import { PencilIcon, PinIcon, PinOffIcon, Trash2Icon } from "lucide-react";

import { Badge, Button, Card, CardContent, CardFooter, Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui";
import type { Note } from "@/lib/notes";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";

type NoteCardProps = {
  note: Note;
  onTogglePin: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onTag?: (tag: string) => void;
};

export function NoteCard({ note, onTogglePin, onEdit, onDelete, onTag }: Readonly<NoteCardProps>) {
  return (
    <Card
      className={cn(
        "group/note gap-3 py-4 transition-shadow hover:shadow-md",
        note.pinned && "border-amber-300/70 bg-amber-50/40 dark:border-amber-500/30 dark:bg-amber-500/5",
      )}
    >
      <CardContent className="flex-1 px-4">
        <button type="button" onClick={onEdit} className="w-full text-left" aria-label="Edit note">
          <p className="line-clamp-6 text-sm leading-relaxed whitespace-pre-wrap">{note.content}</p>
        </button>
      </CardContent>
      <CardFooter className="flex flex-col items-stretch gap-2.5 px-4">
        {note.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {note.tags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                asChild={!!onTag}
                className="font-normal text-muted-foreground"
              >
                {onTag ? (
                  <button type="button" onClick={() => onTag(tag)}>
                    #{tag}
                  </button>
                ) : (
                  <span>#{tag}</span>
                )}
              </Badge>
            ))}
          </div>
        )}
        <div className="flex items-center gap-1">
          <span className="flex-1 truncate text-xs text-muted-foreground">
            {note.pinned && <PinIcon className="mr-1 inline size-3 text-amber-600 dark:text-amber-400" aria-label="Pinned" />}
            Updated {timeAgo(note.updated_at)}
          </span>
          <div className="flex gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover/note:opacity-100 sm:group-focus-within/note:opacity-100">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-sm" onClick={onTogglePin} aria-label={note.pinned ? "Unpin" : "Pin"}>
                  {note.pinned ? <PinOffIcon /> : <PinIcon />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{note.pinned ? "Unpin" : "Pin: June always keeps it in mind"}</TooltipContent>
            </Tooltip>
            <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label="Edit">
              <PencilIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onDelete}
              aria-label="Delete"
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2Icon />
            </Button>
          </div>
        </div>
      </CardFooter>
    </Card>
  );
}
