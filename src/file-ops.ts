/**
 * 基本文件操作函数
 * 实现文件读写、复制、删除等基本操作
 */

import { getFileHandle, getDirHandle, ensureParentDir } from './handle-utils';
import { Buffer } from 'buffer';

type FileContent = string | BufferSource;

/**
 * 读取文件内容
 * @param rootHandle 根目录句柄
 * @param path 文件路径
 * @param options 读取选项
 */
export async function readFile(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  options?: { encoding?: string }
): Promise<string | ArrayBuffer> {
  const handle = await getFileHandle(rootHandle, path, { create: false });
  const file = await handle.getFile();
  
  if (options?.encoding === 'utf-8' || options?.encoding === 'utf8') {
    return await file.text();
  }
  
  return await file.arrayBuffer();
}

/**
 * 写入文件内容
 * @param rootHandle 根目录句柄
 * @param path 文件路径
 * @param data 要写入的数据
 * @param options 写入选项
 */
export async function writeFile(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  data: FileContent,
  options?: { encoding?: string }
): Promise<void> {
  // 确保父目录存在
  await ensureParentDir(rootHandle, path);
  
  // 获取文件句柄
  const handle = await getFileHandle(rootHandle, path, { create: true });
  
  // 创建可写流
  const writable = await handle.createWritable();
  
  // 写入数据
  await writable.write(data);
  
  // 关闭流
  await writable.close();
}

/**
 * 追加内容到文件
 * @param rootHandle 根目录句柄
 * @param path 文件路径
 * @param data 要追加的数据
 * @param options 追加选项
 */
export async function appendFile(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  data: FileContent,
  options?: { encoding?: string }
): Promise<void> {
  try {
    // 先尝试读取现有内容
    const existingContent = await readFile(rootHandle, path);
    
    // 准备新内容
    let newContent: FileContent;
    
    if (typeof data === 'string' && existingContent instanceof ArrayBuffer) {
      // 如果现有内容是ArrayBuffer，新内容是字符串，需要转换
      const existingBuffer = Buffer.from(existingContent);
      const dataBuffer = Buffer.from(data);
      newContent = Buffer.concat([existingBuffer, dataBuffer]);
    } else if (typeof existingContent === 'string' && typeof data === 'string') {
      // 如果都是字符串，直接合并
      newContent = existingContent + data;
    } else if (existingContent instanceof ArrayBuffer && data instanceof ArrayBuffer) {
      // 如果都是二进制数据，使用Buffer合并
      const existingBuffer = Buffer.from(existingContent);
      const dataBuffer = Buffer.from(data);
      newContent = Buffer.concat([existingBuffer, dataBuffer]);
    } else {
      // 其他情况，尝试转换为字符串
      const existingStr = typeof existingContent === 'string' 
        ? existingContent 
        : Buffer.from(existingContent as ArrayBuffer).toString();
      const dataStr = typeof data === 'string'
        ? data
        : Buffer.from(data as ArrayBuffer).toString();
      newContent = existingStr + dataStr;
    }
    
    // 写入合并后的内容
    await writeFile(rootHandle, path, newContent, options);
    
  } catch (error) {
    // 如果文件不存在，直接创建新文件
    if ((error as Error).name === 'NotFoundError') {
      await writeFile(rootHandle, path, data, options);
    } else {
      throw error;
    }
  }
}

/**
 * 复制文件
 * @param rootHandle 根目录句柄
 * @param src 源文件路径
 * @param dest 目标文件路径
 */
export async function copyFile(
  rootHandle: FileSystemDirectoryHandle,
  src: string,
  dest: string
): Promise<void> {
  // 读取源文件内容
  const content = await readFile(rootHandle, src);
  
  // 写入目标文件
  await writeFile(rootHandle, dest, content);
}

/**
 * 删除文件
 * @param rootHandle 根目录句柄
 * @param path 文件路径
 */
export async function unlink(
  rootHandle: FileSystemDirectoryHandle,
  path: string
): Promise<void> {
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 0) {
    throw new Error('Cannot delete root directory');
  }
  
  const filename = parts.pop() as string;
  const parentPath = parts.join('/');
  
  // 获取父目录句柄
  const parentHandle = await getDirHandle(rootHandle, parentPath);
  
  // 删除文件
  await parentHandle.removeEntry(filename);
} 