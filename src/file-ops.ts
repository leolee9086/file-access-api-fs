/**
 * 基本文件操作函数
 * 实现文件读写、复制、删除等基本操作
 */

import { getFileHandle, getDirHandle, ensureParentDir } from './handle-utils';
import { Buffer } from 'buffer';

type FileContent = string | BufferSource;

type ReadFileOptions = { encoding?: string };

function normalizeReadFileOptions(optionsRaw?: ReadFileOptions | string): ReadFileOptions {
  if (typeof optionsRaw === 'string') {
    return { encoding: optionsRaw };
  }
  return optionsRaw || {};
}

/**
 * 读取文件内容
 * @param rootHandle 根目录句柄
 * @param path 文件路径
 * @param optionsRaw 读取选项，可以是字符串编码或选项对象
 */
export async function readFile(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  optionsRaw?: ReadFileOptions | string
): Promise<string | Buffer> {
  const options = normalizeReadFileOptions(optionsRaw);
  const handle = await getFileHandle(rootHandle, path, { create: false });
  const file = await handle.getFile();
  
  if (options.encoding === 'utf-8' || options.encoding === 'utf8') {
    return await file.text();
  }
  
  // 转换为 Buffer 以兼容 Node.js fs API
  return Buffer.from(await file.arrayBuffer());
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
  
  // 创建可写流，默认会覆盖旧内容
  const writable = await handle.createWritable({ keepExistingData: false });
  
  // 显式创建 Blob，提高兼容性
  const blob = new Blob([data]);
  
  // 写入数据
  await writable.write(blob);
  
  // 关闭流以确保数据写入磁盘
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
  // 确保父目录存在
  await ensureParentDir(rootHandle, path);

  const handle = await getFileHandle(rootHandle, path, { create: true });

  // 创建可写流并保留现有数据
  const writable = await handle.createWritable({ keepExistingData: true });

  // 获取文件信息以定位到末尾
  const file = await handle.getFile();
  
  // 将指针移动到文件末尾
  await writable.seek(file.size);

  // 写入数据
  await writable.write(data);

  // 关闭流
  await writable.close();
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