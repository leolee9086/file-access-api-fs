/**
 * 文件系统访问 API - 核心模块
 * 重定向到新的实现
 */

// 为了提供基本错误类
export class NotSupportedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotSupportedError';
  }
}

import { getFileHandle, getDirHandle } from './handle-utils';

export { getFileHandle, getDirHandle }; 