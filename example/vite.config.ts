import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // 添加库的别名，指向构建后的 dist 目录
      'file-access-api': fileURLToPath(new URL('../dist', import.meta.url))
    }
  },
  server: {
    fs: {
      // 允许 Vite 服务访问项目根目录及父目录
      allow: ['..', '../dist']
    }
  },
  optimizeDeps: {
    // 添加依赖预构建
    include: ['buffer']
  }
})
