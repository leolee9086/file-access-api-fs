import { getHandle } from './core';

type FileContent = string | BufferSource;

/**
 * Asynchronously writes data to a file, replacing the file if it already exists.
 *
 * @param path - A path to a file.
 * @param data - The data to write.
 * @returns A promise that resolves once the file has been written.
 */
export async function writeFile(path: string, data: FileContent): Promise<void> {
  const handle = await getHandle(path, { create: true });

  if (handle.kind !== 'file') {
    throw new Error(`The path "${path}" points to a directory, not a file.`);
  }

  const writable = await handle.createWritable();
  await writable.write(data);
  await writable.close();
}

/**
 * Asynchronously reads the entire contents of a file.
 *
 * @param path - A path to a file.
 * @param options - An object with an `encoding` property. If encoding is 'utf-8', it returns a string. Otherwise, it returns an ArrayBuffer.
 * @returns A promise that resolves with the contents of the file.
 */
export async function readFile(path: string, options?: { encoding: 'utf-8' }): Promise<string | ArrayBuffer> {
    const handle = await getHandle(path, { create: false });

    if (handle.kind !== 'file') {
        throw new Error(`The path "${path}" points to a directory, not a file.`);
    }

    const file = await handle.getFile();

    if (options?.encoding === 'utf-8') {
        return file.text();
    } else {
        return file.arrayBuffer();
    }
}

/**
 * 与nodejs的fs.stat类似，返回文件或目录的类型和大小等信息
 *
 * @param path - A path to a file or directory.
 * @returns A promise that resolves with an object containing `isDirectory` and `isFile` properties.
 */
export async function stat(path: string): Promise<{ isDirectory: boolean, isFile: boolean }> {
    const handle = await getHandle(path, { create: false });
    return {
        isDirectory: handle.kind === 'directory',
        isFile: handle.kind === 'file'
    };
}

