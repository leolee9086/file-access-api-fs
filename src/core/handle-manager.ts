/**
 * 文件句柄管理器
 * 基于 File System Access API 实现文件系统访问
 */

import { NotSupportedError } from './error-handler.js';
import { computeNormalizedPath, computePathSegments } from './path-utils.js';

/**
 * 根目录句柄存储
 * 键为根目录名称，值为 FileSystemDirectoryHandle
 */
const rootHandles = new Map<string, FileSystemDirectoryHandle>();

/**
 * 获取句柄的选项
 */
export interface GetHandleOptions {
  create?: boolean;
}

/**
 * 任意文件系统句柄类型
 */
export type AnyHandle = FileSystemDirectoryHandle | FileSystemFileHandle;

/**
 * 获取文件或目录句柄
 * 
 * @param path 虚拟路径
 * @param options 选项
 * @returns Promise<AnyHandle>
 * @throws {NotSupportedError} 如果浏览器不支持 File System Access API
 * @throws {Error} 如果路径无效或用户拒绝权限
 */
export async function getHandle(
  path: string,
  options: GetHandleOptions = {}
): Promise<AnyHandle> {
  if (!window.showDirectoryPicker) {
    throw new NotSupportedError(
      'File System Access API is not supported in this browser.'
    );
  }

  const normalizedPath = computeNormalizedPath(path);
  const pathSegments = computePathSegments(normalizedPath);
  const rootName = pathSegments[0];

  if (!rootName) {
    throw new Error('Invalid path. Cannot operate on the root directory itself.');
  }

  let rootHandle = rootHandles.get(rootName);
  if (!rootHandle) {
    try {
      // 必须在用户手势事件监听器中调用
      rootHandle = await window.showDirectoryPicker({
        id: rootName, // 使用根名称作为选择器的建议ID
        mode: 'readwrite',
      });
      rootHandles.set(rootName, rootHandle);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('User cancelled the directory selection.');
      }
      throw err; // 重新抛出其他错误
    }
  }

  let currentHandle: FileSystemDirectoryHandle = rootHandle;
  
  // 遍历路径段以到达目标句柄的父目录
  for (let i = 1; i < pathSegments.length - 1; i++) {
    const segment = pathSegments[i];
    currentHandle = await currentHandle.getDirectoryHandle(segment, {
      create: options.create,
    });
  }

  const finalSegment = pathSegments[pathSegments.length - 1];
  const isDirectoryPath = path.endsWith('/');

  // 如果路径只是根目录如 "/docs" 或 "/downloads"
  if (pathSegments.length === 1 && finalSegment === rootName) {
    return rootHandle;
  }

  // 如果路径的最终部分是目录
  if (isDirectoryPath) {
    return await currentHandle.getDirectoryHandle(finalSegment, {
      create: options.create,
    });
  }

  // 否则，假设它是文件
  return await currentHandle.getFileHandle(finalSegment, { 
    create: options.create 
  });
}

/**
 * 清除所有根句柄缓存
 * 用于测试或重置状态
 */
export function clearHandleCache(): void {
  rootHandles.clear();
}

/**
 * 获取缓存的根句柄数量
 * 用于调试和监控
 */
export function getCachedHandleCount(): number {
  return rootHandles.size;
}

/**
 * 检查是否有特定根目录的缓存句柄
 */
export function hasRootHandle(rootName: string): boolean {
  return rootHandles.has(rootName);
} 