/**
 * 文件系统句柄操作工具函数
 * 提供低级别的文件/目录句柄获取和路径处理功能
 */

/**
 * 规范化路径，移除多余的斜杠并转换为一致的格式
 */
export function normalizePath(path: string): string {
  // 替换反斜杠为正斜杠
  let normalized = path.replace(/\\/g, '/');
  // 移除重复的斜杠
  normalized = normalized.replace(/\/{2,}/g, '/');
  // 移除首尾斜杠
  normalized = normalized.replace(/^\/|\/$/g, '');
  return normalized;
}

/**
 * 分割路径为片段数组
 */
export function splitPath(path: string): string[] {
  return normalizePath(path).split('/').filter(Boolean);
}

/**
 * 获取文件句柄
 * @param rootHandle 根目录句柄
 * @param path 文件路径
 * @param options 选项，包括是否创建文件
 */
export async function getFileHandle(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  options: { create?: boolean } = {}
): Promise<FileSystemFileHandle> {
  const parts = splitPath(path);
  
  // 空路径视为非法
  if (parts.length === 0) {
    throw new Error('Invalid path: Path cannot be empty');
  }
  
  // 如果只有一级，直接从根目录获取
  if (parts.length === 1) {
    return await rootHandle.getFileHandle(parts[0], { create: options.create });
  }
  
  // 否则，先获取父目录句柄，再获取文件句柄
  let dirHandle = rootHandle;
  
  // 遍历路径中的目录部分
  for (let i = 0; i < parts.length - 1; i++) {
    dirHandle = await dirHandle.getDirectoryHandle(parts[i], { create: options.create });
  }
  
  // 获取文件句柄
  return await dirHandle.getFileHandle(parts[parts.length - 1], { create: options.create });
}

/**
 * 获取目录句柄
 * @param rootHandle 根目录句柄
 * @param path 目录路径
 * @param options 选项，包括是否创建目录
 */
export async function getDirHandle(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  options: { create?: boolean } = {}
): Promise<FileSystemDirectoryHandle> {
  // 空路径返回根目录
  if (!path || path === '.' || path === '/') {
    return rootHandle;
  }
  
  const parts = splitPath(path);
  let dirHandle = rootHandle;
  
  // 递归创建/获取目录
  for (const part of parts) {
    dirHandle = await dirHandle.getDirectoryHandle(part, { create: options.create });
  }
  
  return dirHandle;
}

/**
 * 确保父目录存在
 * @param rootHandle 根目录句柄
 * @param path 文件路径
 */
export async function ensureParentDir(
  rootHandle: FileSystemDirectoryHandle,
  path: string
): Promise<FileSystemDirectoryHandle> {
  const parts = splitPath(path);
  
  // 如果没有目录部分，直接返回根目录
  if (parts.length <= 1) {
    return rootHandle;
  }
  
  // 获取父目录路径
  const parentPath = parts.slice(0, -1).join('/');
  return getDirHandle(rootHandle, parentPath, { create: true });
} 