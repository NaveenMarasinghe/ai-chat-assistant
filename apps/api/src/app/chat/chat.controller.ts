import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type { ChatRequest } from '@org/chat-types';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  /** Streams the reply as NDJSON: one ChatEvent per line. */
  @Post()
  async send(@Body() body: ChatRequest, @Res() res: Response) {
    if (!body?.message?.trim() || !body.threadId) {
      throw new BadRequestException('message and threadId are required');
    }

    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    // Abort the agent run if the client disconnects. Listen on `res`, not
    // `req`: the request emits 'close' as soon as its body has been read.
    const abort = new AbortController();
    res.on('close', () => {
      if (!res.writableFinished) abort.abort();
    });

    try {
      for await (const event of this.chat.stream(
        body.message,
        body.threadId,
        body.resourceId,
        abort.signal,
      )) {
        res.write(JSON.stringify(event) + '\n');
      }
    } catch (err) {
      if (!abort.signal.aborted) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        res.write(JSON.stringify({ type: 'error', message }) + '\n');
      }
    } finally {
      res.end();
    }
  }

  @Get('threads')
  threads(@Query('resourceId') resourceId?: string) {
    return this.chat.listThreads(resourceId);
  }

  @Get('threads/:id/messages')
  messages(@Param('id') id: string, @Query('resourceId') resourceId?: string) {
    return this.chat.getMessages(id, resourceId);
  }

  @Delete('threads/:id')
  async remove(@Param('id') id: string) {
    await this.chat.deleteThread(id);
    return { ok: true };
  }
}
