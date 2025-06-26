/**
 * 文件系统访问 API - Promise API模块
 * 重定向到新的实现
 */

import { readFile, writeFile, appendFile, copyFile } from './file-ops';
import { mkdir, readdir, rmdir, rename } from './dir-ops';
import { stat, access, exists } from './fs-info';

export {
  readFile,
  writeFile,
  appendFile,
  copyFile,
  mkdir,
  readdir,
  rmdir,
  rename,
  stat,
  access,
  exists
}; 