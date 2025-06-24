/**
 * 统一错误处理机制
 * 提供标准化的错误类型和错误处理工具
 */

import type { SystemError, ErrnoCode } from '../types/base';

/**
 * 不支持的功能错误
 * 当浏览器不支持 File System Access API 时抛出
 */
export class NotSupportedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotSupportedError';
  }
}

/**
 * 权限被拒绝错误
 * 当用户拒绝文件系统访问权限时抛出
 */
export class PermissionDeniedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PermissionDeniedError';
  }
}

/**
 * 文件不存在错误
 * 当尝试访问不存在的文件时抛出
 */
export class FileNotFoundError extends Error {
  constructor(path: string) {
    super(`File not found: ${path}`);
    this.name = 'FileNotFoundError';
  }
}

/**
 * 文件已存在错误
 * 当尝试创建已存在的文件时抛出
 */
export class FileExistsError extends Error {
  constructor(path: string) {
    super(`File already exists: ${path}`);
    this.name = 'FileExistsError';
  }
}

/**
 * 目录不存在错误
 * 当尝试访问不存在的目录时抛出
 */
export class DirectoryNotFoundError extends Error {
  constructor(path: string) {
    super(`Directory not found: ${path}`);
    this.name = 'DirectoryNotFoundError';
  }
}

/**
 * 无效路径错误
 * 当提供的路径格式无效时抛出
 */
export class InvalidPathError extends Error {
  constructor(path: string, reason?: string) {
    const message = reason 
      ? `Invalid path "${path}": ${reason}`
      : `Invalid path: ${path}`;
    super(message);
    this.name = 'InvalidPathError';
  }
}

/**
 * 操作不被允许错误
 * 当尝试进行不被允许的操作时抛出
 */
export class OperationNotPermittedError extends Error {
  constructor(operation: string, path?: string) {
    const message = path 
      ? `Operation not permitted: ${operation} on ${path}`
      : `Operation not permitted: ${operation}`;
    super(message);
    this.name = 'OperationNotPermittedError';
  }
}

/**
 * 创建系统错误对象
 * 
 * @param code 错误代码
 * @param message 错误消息
 * @param syscall 系统调用名称
 * @param path 相关路径
 * @param dest 目标路径（用于复制、移动等操作）
 * @returns SystemError 对象
 */
export function createSystemError(
  code: ErrnoCode,
  message: string,
  syscall: string,
  path?: string,
  dest?: string
): SystemError {
  const error = new Error(message) as SystemError;
  error.code = code;
  error.errno = getErrnoFromCode(code);
  error.syscall = syscall;
  error.path = path;
  error.dest = dest;
  return error;
}

/**
 * 从错误代码获取 errno 值
 * 
 * @param code 错误代码
 * @returns errno 值
 */
function getErrnoFromCode(code: ErrnoCode): number {
  const errnoMap: Record<ErrnoCode, number> = {
    'ENOENT': -2,
    'EEXIST': -17,
    'EACCES': -13,
    'EISDIR': -21,
    'ENOTDIR': -20,
    'EPERM': -1,
    'EMFILE': -24,
    'ENOTFOUND': -3008,
    'EBUSY': -16,
    'ENOTEMPTY': -39,
    'EINVAL': -22,
    'EIO': -5,
    'ENOSPC': -28,
    'EROFS': -30,
    'EXDEV': -18,
    'ELOOP': -40,
    'ENAMETOOLONG': -36,
    'ENODEV': -19,
    'ENXIO': -6,
    'EAGAIN': -11,
    'EWOULDBLOCK': -11,
    'EINPROGRESS': -115,
    'EALREADY': -114,
    'ENOTSOCK': -88,
    'EDESTADDRREQ': -89,
    'EMSGSIZE': -90,
    'EPROTOTYPE': -91,
    'ENOPROTOOPT': -92,
    'EPROTONOSUPPORT': -93,
    'ESOCKTNOSUPPORT': -94,
    'EOPNOTSUPP': -95,
    'EPFNOSUPPORT': -96,
    'EAFNOSUPPORT': -97,
    'EADDRINUSE': -98,
    'EADDRNOTAVAIL': -99,
    'ENETDOWN': -100,
    'ENETUNREACH': -101,
    'ENETRESET': -102,
    'ECONNABORTED': -103,
    'ECONNRESET': -104,
    'ENOBUFS': -105,
    'EISCONN': -106,
    'ENOTCONN': -107,
    'ESHUTDOWN': -108,
    'ETOOMANYREFS': -109,
    'ETIMEDOUT': -110,
    'ECONNREFUSED': -111,
    'EHOSTDOWN': -112,
    'EHOSTUNREACH': -113,
    'ENONET': -64,
    'ECANCELED': -125,
    'ENOTIMPL': -4058,
  };
  
  return errnoMap[code] || -1;
}

/**
 * 检查错误是否为特定类型的系统错误
 * 
 * @param error 错误对象
 * @param code 要检查的错误代码
 * @returns 如果匹配返回 true
 */
export function isSystemError(error: unknown, code?: ErrnoCode): error is SystemError {
  if (!(error instanceof Error)) {
    return false;
  }
  
  const systemError = error as SystemError;
  
  if (!systemError.code || !systemError.errno || !systemError.syscall) {
    return false;
  }
  
  if (code) {
    return systemError.code === code;
  }
  
  return true;
}

/**
 * 将 DOMException 转换为相应的文件系统错误
 * 
 * @param error DOMException 错误
 * @param path 相关路径
 * @param syscall 系统调用名称
 * @returns 转换后的错误
 */
export function fromDOMException(
  error: DOMException, 
  path?: string, 
  syscall: string = 'unknown'
): Error {
  switch (error.name) {
    case 'NotFoundError':
      return createSystemError('ENOENT', error.message, syscall, path);
    
    case 'NotAllowedError':
      return createSystemError('EACCES', error.message, syscall, path);
    
    case 'AbortError':
      return new PermissionDeniedError('User cancelled the operation');
    
    case 'TypeMismatchError':
      return createSystemError('EISDIR', error.message, syscall, path);
    
    case 'InvalidModificationError':
      return createSystemError('EEXIST', error.message, syscall, path);
    
    case 'QuotaExceededError':
      return createSystemError('ENOSPC', error.message, syscall, path);
    
    default:
      return createSystemError('EIO', error.message, syscall, path);
  }
}

/**
 * 安全地执行异步操作并处理错误
 * 
 * @param operation 要执行的操作
 * @param syscall 系统调用名称
 * @param path 相关路径
 * @returns Promise<T>
 */
export async function safeAsync<T>(
  operation: () => Promise<T>,
  syscall: string,
  path?: string
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof DOMException) {
      throw fromDOMException(error, path, syscall);
    }
    throw error;
  }
} 