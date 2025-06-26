/**
 * 文件系统访问 API
 * 基于浏览器 File System Access API 实现的 Node.js fs 模块兼容层
 */

// 导出主要 API
import fsFactory, { requestRootDirectory, createFileSystem } from './fs-factory';

// 导出类型和常量
import { constants } from './fs-info';

// 创建并导出默认 API
export { 
  requestRootDirectory,
  createFileSystem,
  constants
};

// 默认导出
export default fsFactory;
