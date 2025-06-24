/**
 * 路径处理工具函数
 * 提供路径规范化、分割等功能
 */

/**
 * 规范化路径，移除冗余分隔符
 * 
 * @param path 要规范化的路径
 * @returns 规范化后的路径
 * 
 * @example
 * computeNormalizedPath('/foo//bar/') -> '/foo/bar'
 * computeNormalizedPath(' C:\\Users\\Test\\') -> '/C/Users/Test'
 */
export function computeNormalizedPath(path: string): string {
  // 替换反斜杠为正斜杠以保持一致性
  let normalized = path.replace(/\\/g, '/');
  
  // 移除冗余斜杠
  normalized = normalized.replace(/\/{2,}/g, '/');
  
  // 移除首尾斜杠，但确保根路径仍为 "/"
  if (normalized.length > 1) {
    normalized = normalized.replace(/^\/|\/$/g, '');
  }
  
  return `/${normalized}`;
}

/**
 * 将规范化路径分割为组成部分
 * 
 * @param path 规范化后的路径
 * @returns 路径段数组
 * 
 * @example
 * computePathSegments('/foo/bar/baz.txt') -> ['foo', 'bar', 'baz.txt']
 */
export function computePathSegments(path: string): string[] {
  return path.replace(/^\/|\/$/g, '').split('/').filter(segment => segment.length > 0);
}

/**
 * 验证路径是否有效
 * 
 * @param path 要验证的路径
 * @returns 如果路径有效返回 true
 */
export function isValidPath(path: string): boolean {
  if (!path || typeof path !== 'string') {
    return false;
  }
  
  // 检查是否包含危险字符
  const dangerousChars = /[<>:"|?*\x00-\x1f]/;
  if (dangerousChars.test(path)) {
    return false;
  }
  
  // 检查路径段是否有效
  const segments = computePathSegments(computeNormalizedPath(path));
  for (const segment of segments) {
    // 空段或只含点的段无效
    if (!segment || segment === '.' || segment === '..') {
      return false;
    }
    
    // Windows 保留名称检查
    const reservedNames = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i;
    if (reservedNames.test(segment)) {
      return false;
    }
  }
  
  return true;
}

/**
 * 获取文件扩展名
 * 
 * @param path 文件路径
 * @returns 文件扩展名（包含点）或空字符串
 */
export function getFileExtension(path: string): string {
  const normalizedPath = computeNormalizedPath(path);
  const segments = computePathSegments(normalizedPath);
  const filename = segments[segments.length - 1];
  
  if (!filename) {
    return '';
  }
  
  const lastDotIndex = filename.lastIndexOf('.');
  if (lastDotIndex === -1 || lastDotIndex === 0) {
    return '';
  }
  
  return filename.substring(lastDotIndex);
}

/**
 * 获取文件名（不含扩展名）
 * 
 * @param path 文件路径
 * @returns 文件名（不含扩展名）
 */
export function getBasename(path: string): string {
  const normalizedPath = computeNormalizedPath(path);
  const segments = computePathSegments(normalizedPath);
  const filename = segments[segments.length - 1];
  
  if (!filename) {
    return '';
  }
  
  const lastDotIndex = filename.lastIndexOf('.');
  if (lastDotIndex === -1 || lastDotIndex === 0) {
    return filename;
  }
  
  return filename.substring(0, lastDotIndex);
}

/**
 * 获取目录路径
 * 
 * @param path 文件路径
 * @returns 目录路径
 */
export function getDirname(path: string): string {
  const normalizedPath = computeNormalizedPath(path);
  const segments = computePathSegments(normalizedPath);
  
  if (segments.length <= 1) {
    return '/';
  }
  
  const dirSegments = segments.slice(0, -1);
  return '/' + dirSegments.join('/');
}

/**
 * 连接路径段
 * 
 * @param segments 路径段
 * @returns 连接后的路径
 */
export function joinPath(...segments: string[]): string {
  const cleanSegments = segments
    .map(segment => segment.replace(/^\/|\/$/g, ''))
    .filter(segment => segment.length > 0);
  
  if (cleanSegments.length === 0) {
    return '/';
  }
  
  return computeNormalizedPath('/' + cleanSegments.join('/'));
}

/**
 * 检查路径是否为绝对路径
 * 
 * @param path 路径
 * @returns 如果是绝对路径返回 true
 */
export function isAbsolutePath(path: string): boolean {
  return path.startsWith('/');
}

/**
 * 检查路径是否为目录路径（以斜杠结尾）
 * 
 * @param path 路径
 * @returns 如果是目录路径返回 true
 */
/**
 * 检查路径是否为目录路径（以斜杠结尾）
 * 
 * @param path 路径
 * @returns 如果是目录路径返回 true
 */
export function isDirectoryPath(path: string): boolean {
  return path.endsWith('/');
} 