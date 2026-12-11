import { Injectable, Logger } from '@nestjs/common';
import { memory, supervisorAgent } from '@org/agents';
import type { ChatEvent } from '@org/chat-types';

const DEFAULT_RESOURCE = 'demo-user';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  /**
   * Runs the supervisor agent and yields simplified events for the client:
   * text deltas plus start/finish markers whenever it delegates to a
   * sub-agent (`agent-*` tool) or workflow (`workflow-*` tool).
   */
  async *stream(
    message: string,
    threadId: string,
    resourceId = DEFAULT_RESOURCE,
    signal?: AbortSignal,
  ): AsyncGenerator<ChatEvent> {
    const output = await supervisorAgent.stream(message, {
      memory: { thread: threadId, resource: resourceId },
      abortSignal: signal,
    });

    let sawError = false;
    const pending = new Map<string, { target: string; kind: 'agent' | 'workflow' }>();

    for await (const chunk of output.fullStream) {
      switch (chunk.type) {
        case 'text-delta':
          yield { type: 'text', delta: chunk.payload.text };
          break;
        case 'tool-call': {
          const d = parseDelegation(chunk.payload.toolName);
          if (d) {
            pending.set(chunk.payload.toolCallId, d);
            yield { type: 'delegation', ...d, status: 'start' };
          }
          break;
        }
        case 'tool-result':
        case 'tool-error': {
          const d = pending.get(chunk.payload.toolCallId);
          if (d) {
            pending.delete(chunk.payload.toolCallId);
            yield { type: 'delegation', ...d, status: 'done' };
          }
          break;
        }
        case 'error':
          sawError = true;
          this.logger.error(chunk.payload.error);
          yield { type: 'error', message: errorMessage(chunk.payload.error) };
          break;
      }
    }
    // Some failures (e.g. a missing API key) end the stream without an
    // `error` chunk and are only exposed on the output object.
    if (output.error && !sawError) {
      this.logger.error(output.error);
      yield { type: 'error', message: errorMessage(output.error) };
    }
    yield { type: 'done' };
  }

  async listThreads(resourceId = DEFAULT_RESOURCE) {
    const { threads } = await memory.listThreads({
      filter: { resourceId },
      orderBy: { field: 'updatedAt', direction: 'DESC' },
    });
    return threads.map((t) => ({ id: t.id, title: t.title, updatedAt: t.updatedAt }));
  }

  async getMessages(threadId: string, resourceId = DEFAULT_RESOURCE) {
    const { messages } = await memory.recall({ threadId, resourceId });
    return messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({
        id: m.id,
        role: m.role,
        text: (m.content.parts ?? [])
          .map((p) => (p.type === 'text' ? p.text : ''))
          .join(''),
      }))
      .filter((m) => m.text.length > 0);
  }

  async deleteThread(threadId: string) {
    await memory.deleteThread(threadId);
  }
}

function parseDelegation(toolName: string) {
  if (toolName.startsWith('agent-')) return { kind: 'agent' as const, target: toolName.slice(6) };
  if (toolName.startsWith('workflow-')) return { kind: 'workflow' as const, target: toolName.slice(9) };
  return undefined;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
