/**
 * 文件监视模块
 * 基于轮询实现的文件和目录监视功能
 */

import { getFileHandle, getDirHandle } from './handle-utils';

// 监视器状态管理
const watchers = new Map();
let nextWatcherId = 1;

// 存储文件最后状态，用于比较变化
const fileStates = new Map();

/**
 * 文件监视选项
 */
interface WatchOptions {
  persistent?: boolean;  // 是否持久监视
  recursive?: boolean;   // 是否递归监视子目录
  interval?: number;     // 轮询间隔(毫秒)
}

/**
 * 文件监视回调函数类型
 */
type WatchListener = (eventType: string, filename: string) => void;

/**
 * 监视文件或目录的变化
 * @param rootHandle 根目录句柄
 * @param path 要监视的路径
 * @param options 监视选项
 * @param listener 变化监听回调函数
 */
export function watch(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  options: WatchOptions | WatchListener = {},
  listener?: WatchListener
): { close: () => boolean, id: number } {
  // 处理参数重载
  if (typeof options === 'function') {
    listener = options;
    options = {};
  }
  
  // 确保有回调函数
  if (!listener) {
    throw new Error('Watcher listener function is required');
  }
  
  // 默认选项
  const settings: Required<WatchOptions> = { 
    persistent: true, 
    recursive: false, 
    interval: 1000,
    ...options as WatchOptions
  };
  
  // 生成监视器ID
  const watcherId = nextWatcherId++;
  
  // 初始化状态获取
  const initPromise = getWatchState(rootHandle, path, settings.recursive);
  initPromise.then(initialState => {
    fileStates.set(watcherId, initialState);
  });
  
  // 设置轮询
  const intervalId = setInterval(async () => {
    try {
      // 获取初始状态
      let prevState = fileStates.get(watcherId);
      if (!prevState) {
        prevState = await initPromise;
        fileStates.set(watcherId, prevState);
        return; // 首次不触发变化事件
      }
      
      // 获取最新状态
      const currentState = await getWatchState(rootHandle, path, settings.recursive);
      
      // 检测变化
      const changes = detectChanges(prevState, currentState);
      
      // 如果有变化，触发事件
      if (changes.length > 0) {
        for (const change of changes) {
          listener(change.eventType, change.filename);
        }
        
        // 更新状态
        fileStates.set(watcherId, currentState);
      }
    } catch (error) {
      // 文件可能被删除或访问被拒绝
      listener('error', (error as Error).message);
      
      if (!settings.persistent) {
        stopWatching(watcherId);
      }
    }
  }, settings.interval);
  
  // 保存监视器信息
  watchers.set(watcherId, {
    path,
    intervalId,
    listener,
    options: settings
  });
  
  // 返回控制对象
  return {
    id: watcherId,
    close: () => stopWatching(watcherId)
  };
}

/**
 * 停止文件监视
 */
function stopWatching(watcherId: number): boolean {
  const watcher = watchers.get(watcherId);
  if (watcher) {
    clearInterval(watcher.intervalId);
    watchers.delete(watcherId);
    fileStates.delete(watcherId);
    return true;
  }
  return false;
}

/**
 * 获取文件或目录的状态信息（用于比较变化）
 */
async function getWatchState(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  recursive: boolean
): Promise<any> {
  try {
    // 尝试作为文件处理
    try {
      const fileHandle = await getFileHandle(rootHandle, path, { create: false });
      const file = await fileHandle.getFile();
      return {
        type: 'file',
        path,
        lastModified: file.lastModified,
        size: file.size
      };
    } catch (error) {
      // 不是文件，尝试作为目录处理
      if ((error as Error).name !== 'TypeMismatchError' && (error as Error).name !== 'NotFoundError') {
        throw error;
      }
    }
    
    // 作为目录处理
    const dirHandle = await getDirHandle(rootHandle, path, { create: false });
    const result = {
      type: 'directory',
      path,
      children: {} as Record<string, any>
    };
    
    // 读取目录内容
    for await (const entry of dirHandle.values()) {
      const childPath = path ? `${path}/${entry.name}` : entry.name;
      
      if (entry.kind === 'file') {
        // 将 FileSystemHandle 断言为 FileSystemFileHandle
        const fileHandle = entry as FileSystemFileHandle;
        const file = await fileHandle.getFile();
        result.children[entry.name] = {
          type: 'file',
          path: childPath,
          lastModified: file.lastModified,
          size: file.size
        };
      } else if (entry.kind === 'directory' && recursive) {
        // 递归处理子目录
        result.children[entry.name] = await getWatchState(rootHandle, childPath, recursive);
      } else if (entry.kind === 'directory') {
        // 非递归模式只记录目录存在
        result.children[entry.name] = {
          type: 'directory',
          path: childPath
        };
      }
    }
    
    return result;
    
  } catch (error) {
    throw new Error(`Failed to get watch state: ${(error as Error).message}`);
  }
}

/**
 * 检测文件/目录的变化
 */
function detectChanges(
  oldState: any,
  newState: any,
  basePath: string = ''
): Array<{eventType: string, filename: string}> {
  const changes: Array<{eventType: string, filename: string}> = [];
  
  // 类型变化
  if (oldState.type !== newState.type) {
    return [{
      eventType: 'change',
      filename: basePath || oldState.path
    }];
  }
  
  // 文件内容变化
  if (oldState.type === 'file') {
    if (oldState.size !== newState.size || oldState.lastModified !== newState.lastModified) {
      return [{
        eventType: 'change',
        filename: basePath || oldState.path
      }];
    }
    return [];
  }
  
  // 目录内容变化
  if (oldState.type === 'directory') {
    // 检查删除的项
    for (const name in oldState.children) {
      if (!newState.children[name]) {
        changes.push({
          eventType: 'rename', // Node.js中用'rename'表示删除
          filename: name
        });
      }
    }
    
    // 检查新增或修改的项
    for (const name in newState.children) {
      const childPath = name;
      
      if (!oldState.children[name]) {
        // 新增
        changes.push({
          eventType: 'rename',
          filename: childPath
        });
      } else {
        // 递归检查变化
        const childChanges = detectChanges(
          oldState.children[name],
          newState.children[name],
          childPath
        );
        changes.push(...childChanges);
      }
    }
  }
  
  return changes;
}

/**
 * 监视单个文件（类似 Node.js 的 fs.watchFile）
 */
export function watchFile(
  rootHandle: FileSystemDirectoryHandle,
  path: string,
  options: { interval?: number, persistent?: boolean } | ((curr: any, prev: any) => void) = {},
  listener?: (curr: any, prev: any) => void
): { close: () => boolean, id: number } {
  // 处理参数重载
  if (typeof options === 'function') {
    listener = options;
    options = {};
  }
  
  // 确保有回调函数
  if (!listener) {
    throw new Error('Watcher listener function is required');
  }
  
  // 默认选项
  const settings = { 
    persistent: true, 
    interval: 5000, 
    ...options as { interval?: number, persistent?: boolean }
  };
  
  // 生成监视器ID
  const watcherId = nextWatcherId++;
  
  // 初始化状态
  let prevStats: any = null;
  getFileHandle(rootHandle, path, { create: false })
    .then(async fileHandle => {
      const file = await fileHandle.getFile();
      prevStats = {
        mtime: new Date(file.lastModified),
        size: file.size
      };
      
      // 设置轮询
      const intervalId = setInterval(async () => {
        try {
          // 获取最新状态
          const handle = await getFileHandle(rootHandle, path, { create: false });
          const file = await handle.getFile();
          
          const currStats = {
            mtime: new Date(file.lastModified),
            size: file.size
          };
          
          // 检测变化
          if (currStats.mtime.getTime() !== prevStats.mtime.getTime() || 
              currStats.size !== prevStats.size) {
            // 触发回调
            listener(currStats, prevStats);
            
            // 更新状态
            prevStats = currStats;
          }
        } catch (error) {
          if (!settings.persistent) {
            stopWatching(watcherId);
          }
        }
      }, settings.interval);
      
      // 保存监视器信息
      watchers.set(watcherId, {
        path,
        intervalId,
        listener,
        options: settings
      });
    })
    .catch(error => {
      throw new Error(`Failed to watch file: ${error.message}`);
    });
  
  // 返回控制对象
  return {
    id: watcherId,
    close: () => stopWatching(watcherId)
  };
}

/**
 * 取消监视文件（类似 Node.js 的 fs.unwatchFile）
 */
export function unwatchFile(path: string, listener?: Function): void {
  // 找出所有匹配路径的监视器
  for (const [id, watcher] of watchers.entries()) {
    if (watcher.path === path) {
      // 如果指定了监听器，只移除该监听器的监视
      if (listener && watcher.listener !== listener) {
        continue;
      }
      
      // 停止监视
      stopWatching(id);
    }
  }
} 