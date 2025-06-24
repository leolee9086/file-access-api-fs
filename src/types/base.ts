/**
 * 基础类型定义
 */

// 路径相关类型
export type PathLike = string | Buffer | URL;

// Node.js Buffer类型兼容
export interface BufferLike {
  readonly length: number;
  [index: number]: number;
}

// 文件编码类型
export type BufferEncoding = 
  | 'ascii'
  | 'utf8'
  | 'utf-8'
  | 'utf16le'
  | 'ucs2'
  | 'ucs-2'
  | 'base64'
  | 'latin1'
  | 'binary'
  | 'hex';

// 文件打开标志
export type OpenMode = 
  | 'r'   // 读取模式
  | 'r+'  // 读写模式
  | 'rs'  // 同步读取模式
  | 'rs+' // 同步读写模式
  | 'w'   // 写入模式（截断）
  | 'wx'  // 写入模式（如果存在则失败）
  | 'w+'  // 读写模式（截断）
  | 'wx+' // 读写模式（如果存在则失败）
  | 'a'   // 追加模式
  | 'ax'  // 追加模式（如果存在则失败）
  | 'a+'  // 读写追加模式
  | 'ax+'; // 读写追加模式（如果存在则失败）

// 文件权限模式
export type Mode = number | string;

// 文件状态信息
export interface Stats {
  isFile(): boolean;
  isDirectory(): boolean;
  isBlockDevice(): boolean;
  isCharacterDevice(): boolean;
  isSymbolicLink(): boolean;
  isFIFO(): boolean;
  isSocket(): boolean;
  dev: number;
  ino: number;
  mode: number;
  nlink: number;
  uid: number;
  gid: number;
  rdev: number;
  size: number;
  blksize: number;
  blocks: number;
  atimeMs: number;
  mtimeMs: number;
  ctimeMs: number;
  birthtimeMs: number;
  atime: Date;
  mtime: Date;
  ctime: Date;
  birthtime: Date;
}

// 错误代码类型
export type ErrnoCode = 
  | 'ENOENT'   // 文件不存在
  | 'EEXIST'   // 文件已存在
  | 'EACCES'   // 权限被拒绝
  | 'EISDIR'   // 是目录
  | 'ENOTDIR'  // 不是目录
  | 'EPERM'    // 操作不被允许
  | 'EMFILE'   // 打开文件太多
  | 'ENOTFOUND' // DNS查找失败
  | 'EBUSY'    // 资源忙碌
  | 'ENOTEMPTY' // 目录不为空
  | 'EINVAL'   // 无效参数
  | 'EIO'      // I/O错误
  | 'ENOSPC'   // 设备空间不足
  | 'EROFS'    // 只读文件系统
  | 'EXDEV'    // 跨设备链接
  | 'ELOOP'    // 符号链接级别太多
  | 'ENAMETOOLONG' // 文件名太长
  | 'ENODEV'   // 设备不存在
  | 'ENXIO'    // 设备不存在或地址无效
  | 'EAGAIN'   // 资源暂时不可用
  | 'EWOULDBLOCK' // 操作会阻塞
  | 'EINPROGRESS' // 操作正在进行
  | 'EALREADY' // 操作已在进行
  | 'ENOTSOCK' // 非套接字操作
  | 'EDESTADDRREQ' // 需要目标地址
  | 'EMSGSIZE' // 消息太长
  | 'EPROTOTYPE' // 协议类型错误
  | 'ENOPROTOOPT' // 协议不可用
  | 'EPROTONOSUPPORT' // 不支持协议
  | 'ESOCKTNOSUPPORT' // 不支持套接字类型
  | 'EOPNOTSUPP' // 操作不支持
  | 'EPFNOSUPPORT' // 不支持协议族
  | 'EAFNOSUPPORT' // 不支持地址族
  | 'EADDRINUSE' // 地址已在使用
  | 'EADDRNOTAVAIL' // 无法分配请求的地址
  | 'ENETDOWN' // 网络已关闭
  | 'ENETUNREACH' // 网络不可达
  | 'ENETRESET' // 网络连接重置
  | 'ECONNABORTED' // 连接被中止
  | 'ECONNRESET' // 连接被重置
  | 'ENOBUFS' // 缓冲区空间不足
  | 'EISCONN' // 套接字已连接
  | 'ENOTCONN' // 套接字未连接
  | 'ESHUTDOWN' // 套接字已关闭
  | 'ETOOMANYREFS' // 引用太多
  | 'ETIMEDOUT' // 连接超时
  | 'ECONNREFUSED' // 连接被拒绝
  | 'EHOSTDOWN' // 主机已关闭
  | 'EHOSTUNREACH' // 主机不可达
  | 'ENONET' // 机器不在网络上
  | 'ECANCELED' // 操作被取消
  | 'ENOTIMPL'; // 功能未实现

// 系统错误接口
export interface SystemError extends Error {
  code: ErrnoCode;
  errno: number;
  syscall: string;
  path?: string;
  dest?: string;
} 