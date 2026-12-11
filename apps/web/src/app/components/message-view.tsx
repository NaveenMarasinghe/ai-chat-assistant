import Markdown from 'react-markdown';
import type { UiMessage } from '../lib/use-chat';

const LABELS: Record<string, string> = {
  researchAgent: 'Research',
  supportAgent: 'Support',
  codeAgent: 'Code',
  summarizeWorkflow: 'Summarize workflow',
};

export function MessageView({ message, streaming }: { message: UiMessage; streaming: boolean }) {
  const delegations = message.delegations ?? [];
  return (
    <div className={`msg msg-${message.role}`}>
      {delegations.length > 0 && (
        <div className="delegations">
          {delegations.map((d, i) => (
            <span key={i} className={`chip ${d.done ? 'chip-done' : 'chip-running'}`}>
              {d.done ? '✓' : <span className="spinner" />} {LABELS[d.target] ?? d.target}
            </span>
          ))}
        </div>
      )}
      {message.text ? (
        <div className="bubble">
          {message.role === 'assistant' ? <Markdown>{message.text}</Markdown> : message.text}
        </div>
      ) : (
        streaming && !message.error && <div className="bubble typing">Thinking…</div>
      )}
      {message.error && <div className="error">⚠ {message.error}</div>}
    </div>
  );
}
