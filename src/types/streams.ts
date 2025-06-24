/**
 * 流操作类型定义
 */

import { PathLike, BufferEncoding, OpenMode, Mode } from './base';

// 读取流选项
export interface ReadStreamOptions {
  flags?: OpenMode;
  encoding?: BufferEncoding;
  fd?: number;
  mode?: Mode;
  autoClose?: boolean;
  emitClose?: boolean;
  start?: number;
  end?: number;
  highWaterMark?: number;
}

// 写入流选项
export interface WriteStreamOptions {
  flags?: OpenMode;
  encoding?: BufferEncoding;
  fd?: number;
  mode?: Mode;
  autoClose?: boolean;
  emitClose?: boolean;
  start?: number;
  highWaterMark?: number;
}

// 读取流接口
export interface ReadStream {
  readable: boolean;
  path: string | Buffer;
  bytesRead: number;
  pending: boolean;
  
  // 事件
  on(event: 'close', listener: () => void): this;
  on(event: 'data', listener: (chunk: Buffer | string) => void): this;
  on(event: 'end', listener: () => void): this;
  on(event: 'error', listener: (err: Error) => void): this;
  on(event: 'open', listener: (fd: number) => void): this;
  on(event: 'ready', listener: () => void): this;
  
  // 方法
  close(callback?: (err?: Error) => void): void;
  destroy(error?: Error): this;
  pause(): this;
  resume(): this;
  pipe<T extends NodeJS.WritableStream>(destination: T, options?: { end?: boolean }): T;
}

// 写入流接口
export interface WriteStream {
  writable: boolean;
  path: string | Buffer;
  bytesWritten: number;
  pending: boolean;
  
  // 事件
  on(event: 'close', listener: () => void): this;
  on(event: 'drain', listener: () => void): this;
  on(event: 'error', listener: (err: Error) => void): this;
  on(event: 'finish', listener: () => void): this;
  on(event: 'open', listener: (fd: number) => void): this;
  on(event: 'ready', listener: () => void): this;
  
  // 方法
  close(callback?: (err?: Error) => void): void;
  destroy(error?: Error): this;
  end(chunk?: any, encoding?: BufferEncoding, callback?: () => void): this;
  write(chunk: any, encoding?: BufferEncoding, callback?: (error: Error | null | undefined) => void): boolean;
} 