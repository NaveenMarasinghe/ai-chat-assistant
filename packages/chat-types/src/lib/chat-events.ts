/** Events streamed from the API to the web client (NDJSON, one per line). */
export type ChatEvent =
  | { type: 'text'; delta: string }
  | { type: 'delegation'; target: string; kind: 'agent' | 'workflow'; status: 'start' | 'done' }
  | { type: 'error'; message: string }
  | { type: 'done' };

export interface ChatRequest {
  message: string;
  threadId: string;
  /** Identifies the user; memory threads are scoped to it. */
  resourceId?: string;
}

export interface ThreadSummary {
  id: string;
  title?: string;
  updatedAt: string | Date;
}

export interface StoredMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}
