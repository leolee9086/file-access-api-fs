/**
 * @/
 *
 * `NotSupportedError` class for features not supported by the browser environment.
 */
export class NotSupportedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotSupportedError';
  }
}

/**
 * A Map to store the handles of the root directories that the user has granted access to.
 * The key is the name of the root directory (e.g., "documents"), and the value is the FileSystemDirectoryHandle.
 */
const rootHandles = new Map<string, FileSystemDirectoryHandle>();

/**
 * Normalizes a path, removing redundant separators.
 * @param path - The path to normalize.
 * @returns The normalized path.
 *
 * @example
 * normalizePath('/foo//bar/') -> '/foo/bar'
 * normalizePath(' C:\\Users\\Test\\') -> '/C/Users/Test'
 */
function normalizePath(path: string): string {
  // Replace backslashes with forward slashes for consistency
  let normalized = path.replace(/\\/g, '/');
  // Remove redundant slashes
  normalized = normalized.replace(/\/{2,}/g, '/');
  // Trim leading/trailing slashes, but ensure root path remains "/"
  if (normalized.length > 1) {
    normalized = normalized.replace(/^\/|\/$/g, '');
  }
  return `/${normalized}`;
}

/**
 * Splits a normalized path into its constituent parts.
 * @param path - The normalized path.
 * @returns An array of path segments.
 *
 * @example
 * splitPath('/foo/bar/baz.txt') -> ['foo', 'bar', 'baz.txt']
 */
function splitPath(path: string): string[] {
  return path.replace(/^\/|\/$/g, '').split('/');
}

interface GetHandleOptions {
  create?: boolean;
}

type AnyHandle = FileSystemDirectoryHandle | FileSystemFileHandle;

/**
 * Retrieves a file or directory handle for a given virtual path.
 * This is the core function that maps a string path to a FileSystem handle.
 *
 * @param path - The virtual path to the file or directory.
 * @param options - Options for the operation. `create: true` will create the file/directory if it doesn't exist.
 * @returns A promise that resolves to the handle.
 * @throws {NotSupportedError} If the File System Access API is not supported.
 * @throws {Error} If the path is invalid or if the user denies permission.
 */
export async function getHandle(
  path: string,
  options: GetHandleOptions = {}
): Promise<AnyHandle> {
  if (!window.showDirectoryPicker) {
    throw new NotSupportedError(
      'The File System Access API is not supported in this browser.'
    );
  }

  const normalizedPath = normalizePath(path);
  const parts = splitPath(normalizedPath);
  const rootName = parts[0];

  if (!rootName) {
    throw new Error('Invalid path. Cannot operate on the root directory itself.');
  }

  let rootHandle = rootHandles.get(rootName);
  if (!rootHandle) {
    try {
      // This MUST be called in a user gesture event listener
      rootHandle = await window.showDirectoryPicker({
        id: rootName, // Use the root name as a suggested ID for the picker
        mode: 'readwrite',
      });
      rootHandles.set(rootName, rootHandle);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('User cancelled the directory selection.');
      }
      throw err; // Rethrow other errors
    }
  }

  let currentHandle: FileSystemDirectoryHandle = rootHandle;
  // Traverse the path parts to get to the target handle's parent directory
  for (let i = 1; i < parts.length - 1; i++) {
    const part = parts[i];
    currentHandle = await currentHandle.getDirectoryHandle(part, {
      create: options.create,
    });
  }

  const finalPart = parts[parts.length - 1];
  const isDirectoryPath = path.endsWith('/');

  // If the path is just a root like "/docs" or "/downloads"
  if (parts.length === 1 && finalPart === rootName) {
    return rootHandle;
  }

  // If the final part of the path is intended to be a directory
  if (isDirectoryPath) {
    return await currentHandle.getDirectoryHandle(finalPart, {
      create: options.create,
    });
  }

  // Otherwise, assume it's a file
  return await currentHandle.getFileHandle(finalPart, { create: options.create });
}
