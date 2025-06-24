/**
 * 回调 API 类型定义
 */

import { PathLike, BufferEncoding, OpenMode, Mode, Stats, SystemError } from './base';
import { Dirent } from './fs-promises';

// 基础回调类型
export type NoParamCallback = (err: SystemError | null) => void;
export type Callback<T> = (err: SystemError | null, result?: T) => void;

// 文件读取回调
export type ReadFileCallback = Callback<Buffer | string>;

// 文件状态回调
export type StatCallback = Callback<Stats>;

// 目录读取回调
export type ReaddirCallback = Callback<string[] | Dirent[]>;

// 文件句柄回调
export type FileHandleCallback = Callback<number>;

// 存在性检查回调
export type ExistsCallback = (exists: boolean) => void;

// 读取文件选项（回调版本）
export interface ReadFileCallbackOptions {
  encoding?: BufferEncoding | null;
  flag?: OpenMode;
}

// 写入文件选项（回调版本）
export interface WriteFileCallbackOptions {
  encoding?: BufferEncoding | null;
  mode?: Mode;
  flag?: OpenMode;
}

// 追加文件选项（回调版本）
export interface AppendFileCallbackOptions {
  encoding?: BufferEncoding | null;
  mode?: Mode;
  flag?: OpenMode;
}

// 创建目录选项（回调版本）
export interface MkdirCallbackOptions {
  recursive?: boolean;
  mode?: Mode;
}

// 读取目录选项（回调版本）
export interface ReaddirCallbackOptions {
  encoding?: BufferEncoding | null;
  withFileTypes?: boolean;
} 