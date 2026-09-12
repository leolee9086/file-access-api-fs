# 🗂️ @foundation/file-access-api-fs

一个将现代浏览器的**文件系统访问API (File System Access API)** 封装成大家所熟悉的 **Node.js `fs` 和 `fs/promises` 风格**接口的轻量级库。

## 🎯 项目目标

原生 `File System Access API` 是基于句柄 (handle) 和事件驱动的，这在处理复杂的文件操作时可能会比较繁琐。本库旨在提供一个更符合直觉、基于路径的抽象层，让开发者可以用熟悉的 `fs` 语法在浏览器中进行强大的文件操作。

## ✨ 特性

- **熟悉的 API**: 同时提供 `fs` (回调式) 和 `fs/promises` (Promise-based) 两种风格的接口。
- **路径为中心**: 内部维护一个从用户授权的目录句柄开始的虚拟路径系统。
- **按需授权**: 在需要时自动向用户请求文件或目录的访问权限。
- **轻量级**: 只专注于封装原生 API，不引入不必要的依赖和抽象。
- **明确的错误处理**: 对于浏览器环境无法实现的功能 (如 `chmod`)，会抛出明确的 `NotSupportedError`。

## 🚀 快速开始 (预期)

### 使用 a_fs/promises (推荐)
```typescript
import { promises as a_fs } from '@foundation/file-access-api-fs';

// 在用户操作（如点击按钮）的事件回调中
async function onSaveButtonClick() {
  try {
    // 第一次操作会触发目录选择器，请求用户授权
    await a_fs.writeFile('/documents/report.txt', 'Hello World!');
    
    const content = await a_fs.readFile('/documents/report.txt', 'utf-8');
    console.log(content); // "Hello World!"
    
    const entries = await a_fs.readdir('/documents');
    console.log(entries); // ['report.txt']
    
  } catch (err) {
    console.error('文件操作失败:', err);
  }
}
```
*(`a_fs` 是 `aliased fs` 的意思，以避免与 Node.js 的原生 `fs` 模块混淆)*

### 使用 a_fs (回调风格)
```typescript
import a_fs from '@foundation/file-access-api-fs';

a_fs.writeFile('/memos/todo.txt', 'Buy milk', (err) => {
  if (err) throw err;
  
  a_fs.readFile('/memos/todo.txt', 'utf-8', (err, data) => {
    if (err) throw err;
    console.log(data); // "Buy milk"
  });
});
```

## ⚠️ 注意事项

- 所有文件操作都必须由**用户交互**（如点击事件）触发，这是浏览器安全模型的硬性要求。
- 首次对某个根目录（如 `/documents`）进行操作时，会自动请求用户选择一个本地目录作为该根目录的挂载点。

## 赞赏

如果这个项目帮到了你，可以请我喝杯咖啡：

![赞赏码](assets/sponsor-qr.png)

也欢迎通过 [爱发电](https://afdian.net/a/leolee9086) 支持。