/**
 * Promise API 类型定义
 */

import { PathLike, BufferEncoding, OpenMode, Mode, Stats } from './base';

// 读取文件选项
export interface ReadFileOptions {
  encoding?: BufferEncoding | null;
  flag?: OpenMode;
  signal?: AbortSignal;
}

// 写入文件选项
export interface WriteFileOptions {
  encoding?: BufferEncoding | null;
  mode?: Mode;
  flag?: OpenMode;
  signal?: AbortSignal;
}

// 追加文件选项
export interface AppendFileOptions {
  encoding?: BufferEncoding | null;
  mode?: Mode;
  flag?: OpenMode;
}

// 创建目录选项
export interface MkdirOptions {
  recursive?: boolean;
  mode?: Mode;
}

// 读取目录选项
export interface ReaddirOptions {
  encoding?: BufferEncoding | null;
  withFileTypes?: boolean;
}

// 目录项
export interface Dirent {
  name: string;
  isFile(): boolean;
  isDirectory(): boolean;
  isBlockDevice(): boolean;
  isCharacterDevice(): boolean;
  isSymbolicLink(): boolean;
  isFIFO(): boolean;
  isSocket(): boolean;
}

// 复制文件选项
export interface CopyFileOptions {
  mode?: number;
}

// 文件句柄接口
export interface FileHandle {
  fd: number;
  readFile(options?: ReadFileOptions): Promise<Buffer | string>;
  writeFile(data: string | Uint8Array, options?: WriteFileOptions): Promise<void>;
  appendFile(data: string | Uint8Array, options?: AppendFileOptions): Promise<void>;
  stat(): Promise<Stats>;
  close(): Promise<void>;
  sync(): Promise<void>;
  truncate(len?: number): Promise<void>;
  utimes(atime: string | number | Date, mtime: string | number | Date): Promise<void>;
  chmod(mode: Mode): Promise<void>;
  chown(uid: number, gid: number): Promise<void>;
}

// 访问权限常量
export const constants = {
  // 文件访问模式
  F_OK: 0, // 文件存在
  R_OK: 4, // 文件可读
  W_OK: 2, // 文件可写
  X_OK: 1, // 文件可执行

  // 文件复制标志
  COPYFILE_EXCL: 1,
  COPYFILE_FICLONE: 2,
  COPYFILE_FICLONE_FORCE: 4,

  // 文件打开标志
  O_RDONLY: 0,
  O_WRONLY: 1,
  O_RDWR: 2,
  O_CREAT: 64,
  O_EXCL: 128,
  O_NOCTTY: 256,
  O_TRUNC: 512,
  O_APPEND: 1024,
  O_DIRECTORY: 65536,
  O_NOATIME: 262144,
  O_NOFOLLOW: 131072,
  O_SYNC: 1052672,
  O_DSYNC: 4096,
  O_DIRECT: 16384,
  O_NONBLOCK: 2048,

  // 文件类型
  S_IFMT: 61440,
  S_IFREG: 32768,
  S_IFDIR: 16384,
  S_IFCHR: 8192,
  S_IFBLK: 24576,
  S_IFIFO: 4096,
  S_IFLNK: 40960,
  S_IFSOCK: 49152,

  // 文件权限
  S_IRWXU: 448,
  S_IRUSR: 256,
  S_IWUSR: 128,
  S_IXUSR: 64,
  S_IRWXG: 56,
  S_IRGRP: 32,
  S_IWGRP: 16,
  S_IXGRP: 8,
  S_IRWXO: 7,
  S_IROTH: 4,
  S_IWOTH: 2,
  S_IXOTH: 1,
} as const; 