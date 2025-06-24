/**
 * 异步文件操作 API (Promise)
 * 基于 File System Access API 实现文件的 CRUD 操作
 */

import { Buffer } from 'buffer';
import { getHandle } from '../core/handle-manager';
import { safeAsync } from '../core/error-handler';
import { isValidPath } from '../core/path-utils';
import { InvalidPathError } from '../core/error-handler';
import type {
  PathLike,
  BufferEncoding
} from '../types/base';
import type {
  ReadFileOptions,
  WriteFileOptions,
  AppendFileOptions,
  CopyFileOptions
} from '../types/fs-promises';

/**
 * 异步读取文件内容
 * 
 * @param path 文件路径
 * @param options 读取选项
 * @returns Promise<Buffer | string>
 */
export async function readFile(
  path: PathLike,
  options?: ReadFileOptions | BufferEncoding | null
): Promise<Buffer | string> {
  const pathStr = path.toString();
  
  if (!isValidPath(pathStr)) {
    throw new InvalidPathError(pathStr);
  }

  // 处理选项参数
  let encoding: BufferEncoding | null = null;
  if (typeof options === 'string') {
    encoding = options;
  } else if (options && typeof options === 'object') {
    encoding = options.encoding || null;
  }

  return safeAsync(async () => {
    const handle = await getHandle(pathStr) as FileSystemFileHandle;
    const file = await handle.getFile();
    
    if (encoding) {
      return await file.text();
    } else {
      const arrayBuffer = await file.arrayBuffer();
      return Buffer.from(arrayBuffer);
    }
  }, 'open', pathStr);
}

/**
 * 异步写入文件
 * 
 * @param path 文件路径
 * @param data 要写入的数据
 * @param options 写入选项
 * @returns Promise<void>
 */
export async function writeFile(
  path: PathLike,
  data: string | Buffer | Uint8Array,
  options?: WriteFileOptions | BufferEncoding | null
): Promise<void> {
  const pathStr = path.toString();
  
  if (!isValidPath(pathStr)) {
    throw new InvalidPathError(pathStr);
  }

  // 处理选项参数
  let encoding: BufferEncoding | null = 'utf8';
  if (typeof options === 'string') {
    encoding = options;
  } else if (options && typeof options === 'object') {
    encoding = options.encoding || 'utf8';
  }

  return safeAsync(async () => {
    const handle = await getHandle(pathStr, { create: true }) as FileSystemFileHandle;
    const writable = await handle.createWritable();
    
    try {
      if (typeof data === 'string') {
        await writable.write(data);
      } else if (data instanceof Buffer) {
        await writable.write(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
      } else {
        await writable.write(data);
      }
    } finally {
      await writable.close();
    }
  }, 'open', pathStr);
}

/**
 * 异步追加文件内容
 * 
 * @param path 文件路径
 * @param data 要追加的数据
 * @param options 追加选项
 * @returns Promise<void>
 */
export async function appendFile(
  path: PathLike,
  data: string | Buffer | Uint8Array,
  options?: AppendFileOptions | BufferEncoding | null
): Promise<void> {
  const pathStr = path.toString();
  
  if (!isValidPath(pathStr)) {
    throw new InvalidPathError(pathStr);
  }

  return safeAsync(async () => {
    // 读取现有内容
    let existingData = '';
    try {
      const handle = await getHandle(pathStr) as FileSystemFileHandle;
      const file = await handle.getFile();
      existingData = await file.text();
    } catch (error) {
      // 文件不存在，忽略错误
    }

    // 合并数据
    let newData: string;
    if (typeof data === 'string') {
      newData = existingData + data;
    } else if (data instanceof Buffer) {
      newData = existingData + data.toString('utf8');
    } else {
      newData = existingData + new TextDecoder().decode(data);
    }

    // 写入合并后的数据
    const handle = await getHandle(pathStr, { create: true }) as FileSystemFileHandle;
    const writable = await handle.createWritable();
    
    try {
      await writable.write(newData);
    } finally {
      await writable.close();
    }
  }, 'open', pathStr);
}

/**
 * 异步复制文件
 * 
 * @param src 源文件路径
 * @param dest 目标文件路径
 * @param mode 复制模式（暂未实现）
 * @returns Promise<void>
 */
export async function copyFile(
  src: PathLike,
  dest: PathLike,
  mode?: number
): Promise<void> {
  const srcStr = src.toString();
  const destStr = dest.toString();
  
  if (!isValidPath(srcStr)) {
    throw new InvalidPathError(srcStr);
  }
  
  if (!isValidPath(destStr)) {
    throw new InvalidPathError(destStr);
  }

  return safeAsync(async () => {
    // 读取源文件
    const srcHandle = await getHandle(srcStr) as FileSystemFileHandle;
    const srcFile = await srcHandle.getFile();
    const srcData = await srcFile.arrayBuffer();

    // 写入目标文件
    const destHandle = await getHandle(destStr, { create: true }) as FileSystemFileHandle;
    const writable = await destHandle.createWritable();
    
    try {
      await writable.write(srcData);
    } finally {
      await writable.close();
    }
  }, 'copyfile', srcStr);
}

/**
 * 异步删除文件
 * 
 * @param path 文件路径
 * @returns Promise<void>
 */
export async function unlink(path: PathLike): Promise<void> {
  const pathStr = path.toString();
  
  if (!isValidPath(pathStr)) {
    throw new InvalidPathError(pathStr);
  }

  return safeAsync(async () => {
    const handle = await getHandle(pathStr) as FileSystemFileHandle;
    // 注意：FileSystemFileHandle.remove() 在某些浏览器中可能不可用
    // 这里我们需要通过父目录来删除文件
    throw new Error('File deletion not yet implemented. FileSystemFileHandle.remove() may not be available in all browsers.');
  }, 'unlink', pathStr);
}

/**
 * 异步重命名文件
 * 
 * @param oldPath 旧文件路径
 * @param newPath 新文件路径
 * @returns Promise<void>
 */
export async function rename(oldPath: PathLike, newPath: PathLike): Promise<void> {
  const oldPathStr = oldPath.toString();
  const newPathStr = newPath.toString();
  
  if (!isValidPath(oldPathStr)) {
    throw new InvalidPathError(oldPathStr);
  }
  
  if (!isValidPath(newPathStr)) {
    throw new InvalidPathError(newPathStr);
  }

  return safeAsync(async () => {
    // 复制到新位置
    await copyFile(oldPathStr, newPathStr);
    
    // 删除原文件
    await unlink(oldPathStr);
  }, 'rename', oldPathStr);
}

/**
 * 异步检查文件访问权限
 * 
 * @param path 文件路径
 * @param mode 访问模式（暂未实现）
 * @returns Promise<void>
 */
export async function access(path: PathLike, mode?: number): Promise<void> {
  const pathStr = path.toString();
  
  if (!isValidPath(pathStr)) {
    throw new InvalidPathError(pathStr);
  }

  return safeAsync(async () => {
    await getHandle(pathStr);
  }, 'access', pathStr);
} 