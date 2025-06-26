/**
 * 文件系统信息函数
 * 实现stat、access、exists等功能
 */

import { getFileHandle, getDirHandle } from './handle-utils';

// 访问模式常量（与Node.js兼容）
export const constants = {
  F_OK: 0, // 文件是否存在
  R_OK: 4, // 可读
  W_OK: 2, // 可写
  X_OK: 1  // 可执行（在浏览器中无法真正实现，模拟支持）
};

/**
 * 文件/目录状态对象
 */
export interface Stats {
  isFile: () => boolean;
  isDirectory: () => boolean;
  isSymbolicLink: () => boolean;
  size: number;
  mtime: Date;
  ctime: Date;
  atime: Date;
  birthtime: Date;
}

/**
 * 获取文件或目录的状态
 * @param rootHandle 根目录句柄
 * @param path 文件/目录路径
 */
export async function stat(
  rootHandle: FileSystemDirectoryHandle,
  path: string
): Promise<Stats> {
  try {
    // 尝试作为文件处理
    try {
      const fileHandle = await getFileHandle(rootHandle, path, { create: false });
      const file = await fileHandle.getFile();
      
      // 创建类似Node.js的Stats对象
      return {
        isFile: () => true,
        isDirectory: () => false,
        isSymbolicLink: () => false,
        size: file.size,
        mtime: new Date(file.lastModified),
        ctime: new Date(file.lastModified),
        atime: new Date(file.lastModified),
        birthtime: new Date(file.lastModified)
      };
    } catch (error) {
      // 可能是目录，或者路径不存在
      if ((error as Error).name !== 'TypeMismatchError' && (error as Error).name !== 'NotFoundError') {
        throw error;
      }
    }
    
    // 作为目录处理
    const dirHandle = await getDirHandle(rootHandle, path, { create: false });
    
    // 目录没有直接的时间戳和大小信息，使用当前时间
    const now = new Date();
    
    return {
      isFile: () => false,
      isDirectory: () => true,
      isSymbolicLink: () => false,
      size: 0, // 目录没有大小
      mtime: now,
      ctime: now,
      atime: now,
      birthtime: now
    };
    
  } catch (error) {
    if ((error as Error).name === 'NotFoundError') {
      throw new Error(`ENOENT: no such file or directory, stat '${path}'`);
    }
    throw error;
  }
}

/**
 * 检查文件/目录的访问权限
 * @param rootHandle 根目录句柄
 * @param path 文件/目录路径
 * @param mode 访问模式
 */
export async function access(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  mode: number = constants.F_OK
): Promise<void> {
  try {
    // 首先检查存在性
    try {
      await getFileHandle(rootHandle, path, { create: false });
      // 文件存在，F_OK检查通过
      
      // 在浏览器中，如果能获取句柄，通常意味着有读写权限
      // 因为File System Access API已经处理了权限请求
      return;
    } catch (error) {
      // 可能是目录，或者路径不存在
      if ((error as Error).name !== 'TypeMismatchError' && (error as Error).name !== 'NotFoundError') {
        throw error;
      }
    }
    
    // 尝试作为目录处理
    await getDirHandle(rootHandle, path, { create: false });
    // 目录存在，F_OK检查通过
    
  } catch (error) {
    if ((error as Error).name === 'NotFoundError') {
      const err = new Error(`ENOENT: no such file or directory, access '${path}'`);
      (err as any).code = 'ENOENT';
      throw err;
    }
    
    // 权限错误
    if ((error as Error).name === 'SecurityError') {
      const err = new Error(`EACCES: permission denied, access '${path}'`);
      (err as any).code = 'EACCES';
      throw err;
    }
    
    throw error;
  }
}

/**
 * 检查文件/目录是否存在
 * @param rootHandle 根目录句柄
 * @param path 文件/目录路径
 */
export async function exists(
  rootHandle: FileSystemDirectoryHandle,
  path: string
): Promise<boolean> {
  try {
    await access(rootHandle, path);
    return true;
  } catch {
    return false;
  }
} 