import type { ChatEvent, StoredMessage, ThreadSummary } from '@org/chat-types';

const RESOURCE_ID = 'demo-user';

/** POST a message and invoke `onEvent` for every NDJSON event streamed back. */
export async function streamChat(
  message: string,
  threadId: string,
  onEvent: (e: ChatEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, threadId, resourceId: RESOURCE_ID }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error(`Request failed: ${res.status}`);

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) if (line.trim()) onEvent(JSON.parse(line) as ChatEvent);
  }
  if (buffer.trim()) onEvent(JSON.parse(buffer) as ChatEvent);
}

export async function listThreads(): Promise<ThreadSummary[]> {
  const res = await fetch(`/api/chat/threads?resourceId=${RESOURCE_ID}`);
  return res.ok ? res.json() : [];
}

export async function getMessages(threadId: string): Promise<StoredMessage[]> {
  const res = await fetch(`/api/chat/threads/${encodeURIComponent(threadId)}/messages?resourceId=${RESOURCE_ID}`);
  return res.ok ? res.json() : [];
}

export async function deleteThread(threadId: string): Promise<void> {
  await fetch(`/api/chat/threads/${encodeURIComponent(threadId)}`, { method: 'DELETE' });
}
