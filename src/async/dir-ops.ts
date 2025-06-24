/**
 * 异步目录操作 API (Promise)
 * 基于 File System Access API 实现目录管理功能
 */

import { getHandle } from '../core/handle-manager';
import { safeAsync } from '../core/error-handler';
import { isValidPath, isDirectoryPath } from '../core/path-utils';
import { InvalidPathError } from '../core/error-handler';
import type { PathLike } from '../types/base';
import type { MkdirOptions, ReaddirOptions, Dirent } from '../types/fs-promises';

/**
 * 异步创建目录
 * 
 * @param path 目录路径
 * @param options 创建选项
 * @returns Promise<string | undefined>
 */
export async function mkdir(
  path: PathLike,
  options?: MkdirOptions | number
): Promise<string | undefined> {
  const pathStr = path.toString();
  
  if (!isValidPath(pathStr)) {
    throw new InvalidPathError(pathStr);
  }

  // 确保路径以斜杠结尾（表示目录）
  const dirPath = isDirectoryPath(pathStr) ? pathStr : pathStr + '/';

  // 处理选项参数
  let recursive = false;
  if (typeof options === 'object' && options !== null) {
    recursive = options.recursive || false;
  }

  return safeAsync(async () => {
    if (recursive) {
      // 递归创建目录
      const segments = dirPath.split('/').filter((s: string) => s);
      let currentPath = '/';
      
      for (const segment of segments) {
        currentPath += segment + '/';
        try {
          await getHandle(currentPath, { create: true });
        } catch (error) {
          // 忽略已存在的目录错误
        }
      }
      
      return pathStr;
    } else {
      // 非递归创建
      await getHandle(dirPath, { create: true });
      return undefined;
    }
  }, 'mkdir', pathStr);
}

/**
 * 异步删除目录
 * 
 * @param path 目录路径
 * @param options 删除选项
 * @returns Promise<void>
 */
export async function rmdir(
  path: PathLike,
  options?: { recursive?: boolean; maxRetries?: number; retryDelay?: number }
): Promise<void> {
  const pathStr = path.toString();
  
  if (!isValidPath(pathStr)) {
    throw new InvalidPathError(pathStr);
  }

  const dirPath = isDirectoryPath(pathStr) ? pathStr : pathStr + '/';

  return safeAsync(async () => {
    const handle = await getHandle(dirPath) as FileSystemDirectoryHandle;
    
    if (options?.recursive) {
      // 递归删除目录内容
      // 注意：entries() 方法在某些浏览器中可能不可用
      // 这里我们暂时抛出错误，之后需要实现替代方案
      throw new Error('Recursive directory deletion not yet implemented. FileSystemDirectoryHandle.entries() may not be available in all browsers.');
    }
    
    // 注意：FileSystemDirectoryHandle.remove() 在某些浏览器中可能不可用
    throw new Error('Directory deletion not yet implemented. FileSystemDirectoryHandle.remove() may not be available in all browsers.');
  }, 'rmdir', pathStr);
}

/**
 * 异步读取目录内容
 * 
 * @param path 目录路径
 * @param options 读取选项
 * @returns Promise<string[] | Dirent[]>
 */
export async function readdir(
  path: PathLike,
  options?: ReaddirOptions | BufferEncoding | null
): Promise<string[] | Dirent[]> {
  const pathStr = path.toString();
  
  if (!isValidPath(pathStr)) {
    throw new InvalidPathError(pathStr);
  }

  const dirPath = isDirectoryPath(pathStr) ? pathStr : pathStr + '/';

  // 处理选项参数
  let withFileTypes = false;
  if (typeof options === 'object' && options !== null) {
    withFileTypes = options.withFileTypes || false;
  }

  return safeAsync(async () => {
    const handle = await getHandle(dirPath) as FileSystemDirectoryHandle;
    const entries: string[] = [];
    const dirents: Dirent[] = [];

    // 注意：entries() 方法在某些浏览器中可能不可用
    // 这里我们暂时抛出错误，之后需要实现替代方案
    throw new Error('Directory reading not yet implemented. FileSystemDirectoryHandle.entries() may not be available in all browsers.');

    return withFileTypes ? dirents : entries;
  }, 'scandir', pathStr);
}

/**
 * 创建 Dirent 对象
 * 
 * @param name 文件/目录名
 * @param handle 文件系统句柄
 * @returns Dirent 对象
 */
function createDirent(name: string, handle: FileSystemHandle): Dirent {
  const isDirectory = handle.kind === 'directory';
  const isFile = handle.kind === 'file';

  return {
    name,
    isFile: () => isFile,
    isDirectory: () => isDirectory,
    isBlockDevice: () => false,
    isCharacterDevice: () => false,
    isSymbolicLink: () => false,
    isFIFO: () => false,
    isSocket: () => false,
  };
} 