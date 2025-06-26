/**
 * 目录操作函数
 * 实现目录创建、读取、删除等基本操作
 */

import { getDirHandle, splitPath } from './handle-utils';

/**
 * 创建目录
 * @param rootHandle 根目录句柄
 * @param path 目录路径
 * @param options 选项，如 {recursive: true} 递归创建目录
 */
export async function mkdir(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  options?: { recursive?: boolean }
): Promise<void> {
  if (!path) {
    throw new Error('Directory path cannot be empty');
  }
  
  // 如果不需要递归创建，使用简单的方式
  if (!options?.recursive) {
    const parts = splitPath(path);
    // 检查父路径是否存在
    if (parts.length > 1) {
      const parentPath = parts.slice(0, -1).join('/');
      try {
        await getDirHandle(rootHandle, parentPath, { create: false });
      } catch (error) {
        throw new Error(`Parent directory does not exist: ${parentPath}`);
      }
    }
    // 创建目录,使用create:true会自动创建父目录
    await getDirHandle(rootHandle, path, { create: true });
    return;
  }
  
  // 递归创建目录,使用create:true会自动创建父目录
  await getDirHandle(rootHandle, path, { create: true });
}

/**
 * 读取目录内容
 * @param rootHandle 根目录句柄
 * @param path 目录路径
 * @param options 选项，如 {withFileTypes: true} 返回文件类型信息
 */
export async function readdir(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  options?: { withFileTypes?: boolean }
): Promise<string[] | { name: string, kind: 'file' | 'directory' }[]> {
  const dirHandle = await getDirHandle(rootHandle, path, { create: false });
  const entries: { name: string, kind: 'file' | 'directory' }[] = [];
  
  // 收集目录中的所有项
  for await (const entry of dirHandle.values()) {
    if (options?.withFileTypes) {
      entries.push({
        name: entry.name,
        kind: entry.kind
      });
    } else {
      entries.push({ name: entry.name, kind: entry.kind });
    }
  }
  
  // 根据选项返回不同格式
  if (options?.withFileTypes) {
    return entries;
  } else {
    return entries.map(entry => entry.name);
  }
}

/**
 * 删除目录
 * @param rootHandle 根目录句柄
 * @param path 目录路径
 * @param options 选项，如 {recursive: true} 递归删除目录
 */
export async function rmdir(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  options?: { recursive?: boolean }
): Promise<void> {
  // 空路径或根路径不允许删除
  if (!path || path === '.' || path === '/') {
    throw new Error('Cannot remove the root directory');
  }
  
  const parts = splitPath(path);
  
  // 只有一级目录的情况
  if (parts.length === 1) {
    await rootHandle.removeEntry(parts[0], { recursive: options?.recursive });
    return;
  }
  
  // 多级目录情况
  const dirName = parts.pop() as string;
  const parentPath = parts.join('/');
  const parentHandle = await getDirHandle(rootHandle, parentPath, { create: false });
  
  // 删除目录
  await parentHandle.removeEntry(dirName, { recursive: options?.recursive });
}

/**
 * 重命名文件或目录
 * @param rootHandle 根目录句柄
 * @param oldPath 原路径
 * @param newPath 新路径
 */
export async function rename(
  rootHandle: FileSystemDirectoryHandle,
  oldPath: string,
  newPath: string
): Promise<void> {
  // 获取要移动的项目的信息
  const entries = await readdir(rootHandle, '.', { withFileTypes: true }) as { name: string, kind: 'file' | 'directory' }[];
  const oldParts = splitPath(oldPath);
  const oldName = oldParts[oldParts.length - 1];
  
  // 检查项目是否存在
  const entryToMove = entries.find(entry => entry.name === oldName);
  if (!entryToMove) {
    throw new Error(`Source ${oldPath} does not exist`);
  }
  
  // 处理文件移动
  // 注意：File System Access API没有直接的移动操作
  // 我们需要先复制，再删除原始文件
  
  // 这里简化实现，实际上需要根据文件还是目录做不同处理
  throw new Error('rename operation is not fully implemented yet');
} 