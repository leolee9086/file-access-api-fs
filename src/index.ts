import * as promises from './promises';
import { NotSupportedError } from './core';
import type { PathLike, WriteFileOptions } from 'fs';
import { Buffer } from 'buffer';

// Use a generic callback type that aligns with Node.js callbacks
type FsCallback<T> = (err: Error | null, data?: T) => void;

function readFile(path: PathLike, options: { encoding: 'utf-8' }, callback: FsCallback<string>): void;
function readFile(path: PathLike, callback: FsCallback<Buffer>): void;
function readFile(path: PathLike, optionsOrCallback: { encoding: 'utf-8' } | FsCallback<Buffer>, callback?: FsCallback<string>): void {
  const hasOptions = typeof optionsOrCallback === 'object' && optionsOrCallback !== null;
  const options = hasOptions ? optionsOrCallback as { encoding: 'utf-8' } : undefined;
  const cb = (hasOptions ? callback : optionsOrCallback) as FsCallback<string | Buffer>;

  if (!cb) {
    throw new Error('Callback function is required.');
  }

  promises.readFile(path.toString(), options)
    .then(data => {
      if (options?.encoding === 'utf-8') {
        // When encoding is specified, return string
        cb(null, data as string);
      } else {
        // When no encoding, convert ArrayBuffer to Buffer for compatibility
        const buffer = Buffer.from(data as ArrayBuffer);
        cb(null, buffer);
      }
    })
    .catch(err => cb(err));
}

function writeFile(path: PathLike, data: any, options: WriteFileOptions, callback: FsCallback<void>): void;
function writeFile(path: PathLike, data: any, callback: FsCallback<void>): void;
function writeFile(path: PathLike, data: any, optionsOrCallback: WriteFileOptions | FsCallback<void>, callback?: FsCallback<void>): void {
    const options = typeof optionsOrCallback === 'object' && optionsOrCallback !== null ? optionsOrCallback : {};
    const cb = (typeof optionsOrCallback === 'function' ? optionsOrCallback : callback) as FsCallback<void>;
    
    if (!cb) {
        throw new Error('Callback function is required.');
    }

    promises.writeFile(path.toString(), data)
        .then(() => cb(null))
        .catch(err => cb(err));
}


// Mimic the node 'fs' module structure
const fs = {
  writeFile,
  readFile,
  // Other callback-style functions can be added here
  promises,
  NotSupportedError,
};

export default fs;

// Also export named functions for direct import
export {
    writeFile,
    readFile,
    promises,
    NotSupportedError
};
