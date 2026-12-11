import { useCallback, useRef, useState } from 'react';
import { getMessages, streamChat } from './api';

export interface Delegation {
  target: string;
  kind: 'agent' | 'workflow';
  done: boolean;
}

export interface UiMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  delegations?: Delegation[];
  error?: string;
}

export function useChat(threadId: string) {
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    setMessages(await getMessages(threadId));
  }, [threadId]);

  const send = useCallback(
    async (text: string) => {
      const assistantId = crypto.randomUUID();
      setMessages((m) => [
        ...m,
        { id: crypto.randomUUID(), role: 'user', text },
        { id: assistantId, role: 'assistant', text: '', delegations: [] },
      ]);
      setBusy(true);

      const patch = (fn: (msg: UiMessage) => UiMessage) =>
        setMessages((m) => m.map((msg) => (msg.id === assistantId ? fn(msg) : msg)));

      const abort = new AbortController();
      abortRef.current = abort;
      try {
        await streamChat(
          text,
          threadId,
          (e) => {
            switch (e.type) {
              case 'text':
                patch((msg) => ({ ...msg, text: msg.text + e.delta }));
                break;
              case 'delegation':
                patch((msg) => {
                  const list = msg.delegations ?? [];
                  if (e.status === 'start') {
                    return { ...msg, delegations: [...list, { target: e.target, kind: e.kind, done: false }] };
                  }
                  const i = list.findIndex((d) => d.target === e.target && !d.done);
                  return {
                    ...msg,
                    delegations: list.map((d, j) => (j === i ? { ...d, done: true } : d)),
                  };
                });
                break;
              case 'error':
                patch((msg) => ({ ...msg, error: e.message }));
                break;
            }
          },
          abort.signal,
        );
      } catch (err) {
        if (!abort.signal.aborted) {
          patch((msg) => ({ ...msg, error: err instanceof Error ? err.message : String(err) }));
        }
      } finally {
        setBusy(false);
        abortRef.current = null;
      }
    },
    [threadId],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  return { messages, busy, send, stop, load, setMessages };
}
