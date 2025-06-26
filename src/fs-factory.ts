/**
 * 文件系统工厂
 * 组合所有功能，提供Node.js风格的API
 */

import { readFile, writeFile, appendFile, copyFile, unlink } from './file-ops';
import { mkdir, readdir, rmdir, rename } from './dir-ops';
import { stat, access, exists, constants } from './fs-info';
import { watch, watchFile, unwatchFile } from './watcher';
import { Buffer } from 'buffer';

// 回调风格API的类型
type Callback<T> = (err: Error | null, result?: T) => void;

/**
 * 请求文件系统访问权限
 * @returns Promise<FileSystemDirectoryHandle> 根目录句柄
 */
export async function requestRootDirectory(): Promise<FileSystemDirectoryHandle> {
  if (!('showDirectoryPicker' in window)) {
    throw new Error('File System Access API is not supported in this browser');
  }
  
  try {
    // 使用类型断言确保 TypeScript 知道这是有效的 API
    const dirPicker = window.showDirectoryPicker as (options?: {
      id?: string;
      mode?: 'read' | 'readwrite';
    }) => Promise<FileSystemDirectoryHandle>;
    
    return await dirPicker({
      id: 'file_access_api_root',
      mode: 'readwrite'
    });
  } catch (error) {
    if ((error as DOMException).name === 'AbortError') {
      throw new Error('User canceled directory selection');
    }
    throw error;
  }
}

/**
 * 创建不支持的同步函数错误抛出器
 */
function createSyncError(fnName: string): never {
  throw new Error(`${fnName}: Synchronous API is not supported in browser environment`);
}

/**
 * 创建文件系统实例
 * @param rootHandle 根目录句柄
 * @returns 完整的文件系统API对象
 */
export function createFileSystem(rootHandle: FileSystemDirectoryHandle) {
  // 回调风格API实现
  function readFileCallback(
    path: string, 
    optionsOrCallback: any,
    callback?: Callback<string | Buffer>
  ) {
    // 处理参数
    const hasOptions = typeof optionsOrCallback === 'object' && optionsOrCallback !== null;
    const options = hasOptions ? optionsOrCallback : {};
    const cb = (hasOptions ? callback : optionsOrCallback) as Callback<string | Buffer>;
    
    if (typeof cb !== 'function') {
      throw new Error('Callback function is required');
    }
    
    // 调用 Promise 版本并处理回调
    readFile(rootHandle, path, options)
      .then(data => {
        if (typeof data === 'string') {
          cb(null, data);
        } else {
          cb(null, Buffer.from(data));
        }
      })
      .catch(err => cb(err));
  }
  
  function writeFileCallback(
    path: string,
    data: any,
    optionsOrCallback: any,
    callback?: Callback<void>
  ) {
    // 处理参数
    const hasOptions = typeof optionsOrCallback === 'object' && optionsOrCallback !== null;
    const options = hasOptions ? optionsOrCallback : {};
    const cb = (hasOptions ? callback : optionsOrCallback) as Callback<void>;
    
    if (typeof cb !== 'function') {
      throw new Error('Callback function is required');
    }
    
    // 调用 Promise 版本并处理回调
    writeFile(rootHandle, path, data, options)
      .then(() => cb(null))
      .catch(err => cb(err));
  }
  
  // 更多回调风格API...
  function appendFileCallback(
    path: string,
    data: any,
    optionsOrCallback: any,
    callback?: Callback<void>
  ) {
    const hasOptions = typeof optionsOrCallback === 'object' && optionsOrCallback !== null;
    const options = hasOptions ? optionsOrCallback : {};
    const cb = (hasOptions ? callback : optionsOrCallback) as Callback<void>;
    
    appendFile(rootHandle, path, data, options)
      .then(() => cb(null))
      .catch(err => cb(err));
  }
  
  function mkdirCallback(
    path: string,
    optionsOrCallback: any,
    callback?: Callback<void>
  ) {
    const hasOptions = typeof optionsOrCallback === 'object' && optionsOrCallback !== null;
    const options = hasOptions ? optionsOrCallback : {};
    const cb = (hasOptions ? callback : optionsOrCallback) as Callback<void>;
    
    mkdir(rootHandle, path, options)
      .then(() => cb(null))
      .catch(err => cb(err));
  }
  
  function statCallback(
    path: string,
    callback: Callback<any>
  ) {
    stat(rootHandle, path)
      .then(stats => callback(null, stats))
      .catch(err => callback(err));
  }
  
  // Promise API
  const promiseAPI = {
    readFile: (path: string, options?: any) => readFile(rootHandle, path, options),
    writeFile: (path: string, data: any, options?: any) => writeFile(rootHandle, path, data, options),
    appendFile: (path: string, data: any, options?: any) => appendFile(rootHandle, path, data, options),
    copyFile: (src: string, dest: string) => copyFile(rootHandle, src, dest),
    mkdir: (path: string, options?: any) => mkdir(rootHandle, path, options),
    readdir: (path: string, options?: any) => readdir(rootHandle, path, options),
    rmdir: (path: string, options?: any) => rmdir(rootHandle, path, options),
    unlink: (path: string) => unlink(rootHandle, path),
    rename: (oldPath: string, newPath: string) => rename(rootHandle, oldPath, newPath),
    stat: (path: string) => stat(rootHandle, path),
    access: (path: string, mode?: number) => access(rootHandle, path, mode),
    exists: (path: string) => exists(rootHandle, path),
  };
  
  // 同步API占位符（直接抛出错误）
  const syncAPI = {
    readFileSync: () => createSyncError('readFileSync'),
    writeFileSync: () => createSyncError('writeFileSync'),
    appendFileSync: () => createSyncError('appendFileSync'),
    mkdirSync: () => createSyncError('mkdirSync'),
    readdirSync: () => createSyncError('readdirSync'),
    rmdirSync: () => createSyncError('rmdirSync'),
    unlinkSync: () => createSyncError('unlinkSync'),
    renameSync: () => createSyncError('renameSync'),
    statSync: () => createSyncError('statSync'),
    accessSync: () => createSyncError('accessSync'),
    existsSync: () => createSyncError('existsSync'),
    copyFileSync: () => createSyncError('copyFileSync'),
    openSync: () => createSyncError('openSync'),
    closeSync: () => createSyncError('closeSync'),
    readSync: () => createSyncError('readSync'),
    writeSync: () => createSyncError('writeSync'),
    lstatSync: () => createSyncError('lstatSync'),
    chmodSync: () => createSyncError('chmodSync'),
    chownSync: () => createSyncError('chownSync')
  };
  
  // 组合完整文件系统API
  const fs = {
    // 回调风格API
    readFile: readFileCallback,
    writeFile: writeFileCallback,
    appendFile: appendFileCallback,
    mkdir: mkdirCallback,
    stat: statCallback,
    
    // Promise API
    promises: promiseAPI,
    
    // 文件监视API
    watch: (path: string, options?: any, listener?: any) => watch(rootHandle, path, options, listener),
    watchFile: (path: string, options?: any, listener?: any) => watchFile(rootHandle, path, options, listener),
    unwatchFile: (path: string, listener?: Function) => unwatchFile(path, listener),
    
    // 同步API占位符
    ...syncAPI,
    
    // 常量
    constants,
    
    // 额外信息
    rootHandle,
  };
  
  return fs;
}

// 完整API的构建与导出
export default {
  requestRootDirectory,
  createFileSystem
}; 