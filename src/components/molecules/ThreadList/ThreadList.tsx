"use client";

import { CheckIcon, HistoryIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { deleteThread } from "@/actions/threads";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui";
import type { ThreadSummary } from "@/lib/ai";
import { cn } from "@/lib/utils";

const formatDay = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

type ThreadListProps = {
  threads: ThreadSummary[];
  currentId: string;
};

/** The most recent conversations, searchable by title. Picking one reopens it; each can be deleted. */
export function ThreadList({ threads, currentId }: Readonly<ThreadListProps>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [doomed, setDoomed] = useState<ThreadSummary | null>(null);
  const [deleting, startDelete] = useTransition();

  function remove(thread: ThreadSummary) {
    startDelete(async () => {
      const result = await deleteThread(thread.id);
      if (!result.ok) {
        toast.error(
          result.error.code === "conflict" ? "June is still answering in that chat. Try again in a moment." : result.error.message,
        );
        return;
      }
      setDoomed(null);
      toast.success("Conversation deleted");
      if (thread.id === currentId) router.push("/");
      else router.refresh();
    });
  }

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Past conversations" title="Past conversations">
            <HistoryIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-0">
          <Command>
            <CommandInput placeholder="Search conversations…" />
            <CommandList className="max-h-80">
              <CommandEmpty>{threads.length === 0 ? "No conversations yet." : "No conversation matches."}</CommandEmpty>
              <CommandGroup heading="Recent">
                {threads.map((thread) => {
                  const current = thread.id === currentId;
                  return (
                    <CommandItem
                      key={thread.id}
                      value={`${thread.title} ${thread.id}`}
                      onSelect={() => {
                        setOpen(false);
                        if (!current) router.push(`/?thread=${encodeURIComponent(thread.id)}`);
                      }}
                      className="group/thread gap-2"
                    >
                      <CheckIcon className={cn("size-3.5 shrink-0", !current && "invisible")} aria-hidden />
                      <span className="truncate">{thread.title}</span>
                      <span className="ml-auto shrink-0 text-xs text-muted-foreground group-hover/thread:hidden group-data-[selected=true]/thread:hidden">
                        {formatDay.format(new Date(thread.updated_at))}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Delete “${thread.title}”`}
                        className="ml-auto hidden text-muted-foreground hover:text-destructive group-hover/thread:inline-flex group-data-[selected=true]/thread:inline-flex"
                        // Keep the row from opening the conversation.
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          setOpen(false);
                          setDoomed(thread);
                        }}
                      >
                        <Trash2Icon />
                      </Button>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <AlertDialog open={doomed !== null} onOpenChange={(next) => !next && !deleting && setDoomed(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              “{doomed?.title}” and everything said in it will be deleted. Notes, reminders and transactions June saved
              stay.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault();
                if (doomed) remove(doomed);
              }}
            >
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
