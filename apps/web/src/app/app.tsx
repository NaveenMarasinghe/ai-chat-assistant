import type { ThreadSummary } from '@org/chat-types';
import { useEffect, useRef, useState } from 'react';
import { MessageView } from './components/message-view';
import { deleteThread, listThreads } from './lib/api';
import { useChat } from './lib/use-chat';

const SUGGESTIONS = [
  'What is your refund policy?',
  'Where is my order ORD-1001?',
  'Review this: function add(a, b) { return a - b }',
  'My order ORD-1002 arrived damaged and I also want to know shipping times.',
];

export function App() {
  const [threadId, setThreadId] = useState<string>(() => crypto.randomUUID());
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [input, setInput] = useState('');
  const { messages, busy, send, stop, load, setMessages } = useChat(threadId);
  const endRef = useRef<HTMLDivElement>(null);

  const refreshThreads = () => listThreads().then(setThreads);

  useEffect(() => {
    refreshThreads();
  }, []);
  useEffect(() => {
    if (!busy) refreshThreads();
  }, [busy]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const openThread = (id: string) => {
    setThreadId(id);
  };
  useEffect(() => {
    load();
  }, [load]);

  const newChat = () => {
    setThreadId(crypto.randomUUID());
    setMessages([]);
  };

  const submit = (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    setInput('');
    send(t);
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <button className="new-chat" onClick={newChat}>+ New chat</button>
        <nav>
          {threads.map((t) => (
            <div key={t.id} className={`thread ${t.id === threadId ? 'active' : ''}`}>
              <button className="thread-title" onClick={() => openThread(t.id)}>
                {t.title || 'Untitled chat'}
              </button>
              <button
                className="thread-delete"
                title="Delete chat"
                onClick={async () => {
                  await deleteThread(t.id);
                  if (t.id === threadId) newChat();
                  refreshThreads();
                }}
              >
                ×
              </button>
            </div>
          ))}
        </nav>
      </aside>

      <main className="chat">
        <div className="messages">
          {messages.length === 0 && (
            <div className="empty">
              <h1>How can I help?</h1>
              <p>I route your request to research, support or code specialists.</p>
              <div className="suggestions">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => submit(s)}>{s}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <MessageView key={m.id} message={m} streaming={busy && i === messages.length - 1} />
          ))}
          <div ref={endRef} />
        </div>

        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <textarea
            value={input}
            placeholder="Message the assistant…"
            rows={1}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit(input);
              }
            }}
          />
          {busy ? (
            <button type="button" onClick={stop}>Stop</button>
          ) : (
            <button type="submit" disabled={!input.trim()}>Send</button>
          )}
        </form>
      </main>
    </div>
  );
}

export default App;
