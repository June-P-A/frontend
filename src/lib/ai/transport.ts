import type { ChatTransport, UIMessageChunk } from "ai";

import { FALLBACK_REPLY, SCRIPT, type ScriptStep } from "./script";
import type { ChatMessage } from "./types";

const CHUNK_DELAY_MS = 16;
const THINK_PAUSE_MS = 400;

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal?.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });

// Splits text into small slices so it streams in word-sized deltas.
const toDeltas = (text: string) => text.match(/\s*\S+\s*|\s+/g) ?? [text];

async function* streamStep(
  step: ScriptStep,
  id: string,
  signal?: AbortSignal
): AsyncGenerator<UIMessageChunk> {
  if (step.kind === "reasoning") {
    yield { type: "reasoning-start", id };
    for (const delta of toDeltas(step.text)) {
      yield { type: "reasoning-delta", id, delta };
      await sleep(CHUNK_DELAY_MS, signal);
    }
    yield { type: "reasoning-end", id };
    await sleep(THINK_PAUSE_MS, signal);
    return;
  }

  if (step.kind === "tool") {
    yield {
      type: "tool-input-available",
      toolCallId: id,
      toolName: "runCommand",
      input: { command: step.command },
    };
    await sleep(step.runMs, signal);
    yield {
      type: "tool-output-available",
      toolCallId: id,
      output: { stdout: step.stdout },
    };
    await sleep(500, signal);
    return;
  }

  yield { type: "text-start", id };
  for (const delta of toDeltas(step.text)) {
    yield { type: "text-delta", id, delta };
    await sleep(CHUNK_DELAY_MS, signal);
  }
  yield { type: "text-end", id };
}

async function* streamTurn(
  steps: ScriptStep[],
  signal?: AbortSignal
): AsyncGenerator<UIMessageChunk> {
  yield { type: "start" };
  yield { type: "start-step" };
  // Short pause so the "submitted" state is visible before streaming starts.
  await sleep(600, signal);
  for (const [index, step] of steps.entries()) {
    if (signal?.aborted) break;
    yield* streamStep(step, `${step.kind}-${index}`, signal);
  }
  yield { type: "finish-step" };
  yield { type: "finish" };
}

/** Streams the scripted assistant reply that follows the latest user message. */
export const scriptedTransport: ChatTransport<ChatMessage> = {
  async sendMessages({ messages, abortSignal }) {
    const turnIndex = messages.filter((m) => m.role === "user").length - 1;
    const steps: ScriptStep[] = SCRIPT[turnIndex]?.steps ?? [
      { kind: "text", text: FALLBACK_REPLY },
    ];
    const generator = streamTurn(steps, abortSignal);

    return new ReadableStream<UIMessageChunk>({
      async pull(controller) {
        const { value, done } = await generator.next();
        if (done) controller.close();
        else controller.enqueue(value);
      },
      cancel() {
        void generator.return(undefined);
      },
    });
  },
  async reconnectToStream() {
    return null;
  },
};
