/**
 * 异步文件信息 API (Promise)
 * 基于 File System Access API 实现文件状态和信息查询
 */

import { getHandle } from '../core/handle-manager';
import { safeAsync } from '../core/error-handler';
import { isValidPath } from '../core/path-utils';
import { InvalidPathError } from '../core/error-handler';
import type { PathLike } from '../types/base';
import type { Stats } from '../types/base';

/**
 * 异步获取文件状态信息
 * 
 * @param path 文件或目录路径
 * @param options 选项（暂未实现）
 * @returns Promise<Stats>
 */
export async function stat(
  path: PathLike,
  options?: { bigint?: boolean }
): Promise<Stats> {
  const pathStr = path.toString();
  
  if (!isValidPath(pathStr)) {
    throw new InvalidPathError(pathStr);
  }

  return safeAsync(async () => {
    const handle = await getHandle(pathStr);
    
    if (handle.kind === 'file') {
      const fileHandle = handle as FileSystemFileHandle;
      const file = await fileHandle.getFile();
      
      return createFileStats(file);
    } else {
      const dirHandle = handle as FileSystemDirectoryHandle;
      return createDirectoryStats();
    }
  }, 'stat', pathStr);
}

/**
 * 异步获取文件状态信息（如果是符号链接则不解析）
 * 注意：File System Access API 不支持符号链接，所以等同于 stat
 * 
 * @param path 文件或目录路径
 * @param options 选项（暂未实现）
 * @returns Promise<Stats>
 */
export async function lstat(
  path: PathLike,
  options?: { bigint?: boolean }
): Promise<Stats> {
  // File System Access API 不支持符号链接，所以与 stat 相同
  return stat(path, options);
}

/**
 * 检查文件是否存在
 * 
 * @param path 文件路径
 * @returns Promise<boolean>
 */
export async function exists(path: PathLike): Promise<boolean> {
  const pathStr = path.toString();
  
  if (!isValidPath(pathStr)) {
    return false;
  }

  try {
    await getHandle(pathStr);
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * 创建文件统计信息对象
 * 
 * @param file File 对象
 * @returns Stats 对象
 */
function createFileStats(file: File): Stats {
  const now = new Date();
  const lastModified = new Date(file.lastModified);

  return {
    isFile: () => true,
    isDirectory: () => false,
    isBlockDevice: () => false,
    isCharacterDevice: () => false,
    isSymbolicLink: () => false,
    isFIFO: () => false,
    isSocket: () => false,
    dev: 0,
    ino: 0,
    mode: 33188, // 0o100644 (regular file)
    nlink: 1,
    uid: 0,
    gid: 0,
    rdev: 0,
    size: file.size,
    blksize: 4096,
    blocks: Math.ceil(file.size / 512),
    atimeMs: now.getTime(),
    mtimeMs: lastModified.getTime(),
    ctimeMs: lastModified.getTime(),
    birthtimeMs: lastModified.getTime(),
    atime: now,
    mtime: lastModified,
    ctime: lastModified,
    birthtime: lastModified,
  };
}

/**
 * 创建目录统计信息对象
 * 
 * @returns Stats 对象
 */
function createDirectoryStats(): Stats {
  const now = new Date();

  return {
    isFile: () => false,
    isDirectory: () => true,
    isBlockDevice: () => false,
    isCharacterDevice: () => false,
    isSymbolicLink: () => false,
    isFIFO: () => false,
    isSocket: () => false,
    dev: 0,
    ino: 0,
    mode: 16877, // 0o40755 (directory)
    nlink: 2,
    uid: 0,
    gid: 0,
    rdev: 0,
    size: 4096,
    blksize: 4096,
    blocks: 8,
    atimeMs: now.getTime(),
    mtimeMs: now.getTime(),
    ctimeMs: now.getTime(),
    birthtimeMs: now.getTime(),
    atime: now,
    mtime: now,
    ctime: now,
    birthtime: now,
  };
} 