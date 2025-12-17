<template>
  <div class="test-runner">
    <h2>
      📁 文件系统浏览器
      <span :class="`status-${testStatus}`">{{ testStatusText }}</span>
    </h2>
    
    <!-- 授权区域 -->
    <div v-if="!fs" class="auth-section">
      <p>点击按钮授权访问一个目录，然后开始浏览文件系统。</p>
      <button @click="requestAccess" :disabled="isLoading">
        {{ isLoading ? '授权中...' : '选择目录并授权' }}
      </button>
    </div>

    <!-- 文件浏览器 -->
    <div v-if="fs" class="file-browser">
      <!-- 路径导航 -->
      <div class="path-navigator">
        <span class="path-label">当前路径:</span>
        <div class="path-breadcrumb">
          <span 
            v-for="(part, index) in currentPathParts" 
            :key="index"
            @click="navigateToPath(getPathUpTo(index))"
            :class="{ 'clickable': index < currentPathParts.length - 1 }"
          >
            {{ part || '根目录' }}
          </span>
          <span v-if="currentPathParts.length > 0">/</span>
        </div>
      </div>

      <!-- 搜索框 -->
      <div class="search-section">
        <input 
          v-model="searchTerm" 
          placeholder="搜索文件或文件夹..." 
          @input="filterFiles"
          class="search-input"
        />
        <button @click="refreshCurrentDir" class="refresh-btn">🔄 刷新</button>
      </div>

      <!-- 文件列表 -->
      <div class="file-list">
        <div class="list-header">
          <span class="name-col">名称</span>
          <span class="type-col">类型</span>
          <span class="size-col">大小</span>
          <span class="date-col">修改时间</span>
        </div>
        
        <div v-if="isLoading" class="loading">
          <span>加载中...</span>
        </div>
        
        <div v-else-if="filteredFiles.length === 0" class="empty-state">
          <span>{{ searchTerm ? '没有找到匹配的文件' : '目录为空' }}</span>
        </div>
        
        <div v-else class="file-items">
          <div 
            v-for="item in filteredFiles" 
            :key="item.name"
            @click="handleItemClick(item)"
            class="file-item"
            :class="{ 'is-directory': item.isDirectory }"
          >
            <span class="name-col">
              <span class="icon">{{ item.isDirectory ? '📁' : getFileIcon(item.name) }}</span>
              {{ item.name }}
            </span>
            <span class="type-col">{{ item.isDirectory ? '文件夹' : getFileType(item.name) }}</span>
            <span class="size-col">{{ formatFileSize(item.size) }}</span>
            <span class="date-col">{{ formatDate(item.lastModified) }}</span>
          </div>
        </div>
      </div>

      <!-- 文件预览 -->
      <div v-if="selectedFile && !selectedFile.isDirectory" class="file-preview">
        <h3>文件预览: {{ selectedFile.name }}</h3>
        <div class="preview-content">
          <pre v-if="fileContent">{{ fileContent }}</pre>
          <div v-else class="preview-loading">加载文件内容中...</div>
        </div>
      </div>
    </div>

    <!-- 错误提示 -->
    <div v-if="error" class="error-message">
      <span>❌ {{ error }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import fsFactory from 'file-access-api';

interface FileItem {
  name: string;
  isDirectory: boolean;
  size: number;
  lastModified: number;
}

const fs = ref<any>(null);
const isLoading = ref(false);
const testStatus = ref('pending');
const testStatusText = ref('待定');
const error = ref('');

// 文件浏览相关
const currentPath = ref('');
const currentFiles = ref<FileItem[]>([]);
const filteredFiles = ref<FileItem[]>([]);
const searchTerm = ref('');
const selectedFile = ref<FileItem | null>(null);
const fileContent = ref('');

// 计算当前路径的各个部分
const currentPathParts = computed(() => {
  return currentPath.value.split('/').filter(part => part.length > 0);
});

// 请求目录访问权限
const requestAccess = async () => {
  if (isLoading.value) return;
  
  isLoading.value = true;
  error.value = '';
  
  try {
    // @ts-ignore
    const rootHandle = await window.showDirectoryPicker();
    fs.value = fsFactory.createFileSystem(rootHandle);
    currentPath.value = '';
    await loadDirectoryContents();
    testStatus.value = 'passed';
    testStatusText.value = '已连接';
  } catch (err) {
    error.value = err instanceof Error ? err.message : '授权失败';
    testStatus.value = 'failed';
    testStatusText.value = '失败';
  } finally {
    isLoading.value = false;
  }
};

// 加载目录内容
const loadDirectoryContents = async () => {
  if (!fs.value) return;
  
  isLoading.value = true;
  error.value = '';
  
  try {
    const entries = await fs.value.promises.readdir(currentPath.value || '.');
    const files: FileItem[] = [];
    
    for (const entry of entries) {
      try {
        const stat = await fs.value.promises.stat(
          currentPath.value ? `${currentPath.value}/${entry}` : entry
        );
        
        files.push({
          name: entry,
          isDirectory: stat.isDirectory(),
          size: stat.size || 0,
          lastModified: stat.mtime?.getTime() || Date.now()
        });
      } catch (err) {
        console.warn(`无法获取 ${entry} 的详细信息:`, err);
      }
    }
    
    // 按类型和名称排序
    currentFiles.value = files.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) {
        return a.isDirectory ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
    
    filterFiles();
  } catch (err) {
    error.value = err instanceof Error ? err.message : '加载目录失败';
  } finally {
    isLoading.value = false;
  }
};

// 过滤文件
const filterFiles = () => {
  if (!searchTerm.value) {
    filteredFiles.value = currentFiles.value;
    return;
  }
  
  const term = searchTerm.value.toLowerCase();
  filteredFiles.value = currentFiles.value.filter(item => 
    item.name.toLowerCase().includes(term)
  );
};

// 处理文件项点击
const handleItemClick = async (item: FileItem) => {
  if (item.isDirectory) {
    // 进入目录
    const newPath = currentPath.value ? `${currentPath.value}/${item.name}` : item.name;
    currentPath.value = newPath;
    selectedFile.value = null;
    fileContent.value = '';
    await loadDirectoryContents();
  } else {
    // 预览文件
    selectedFile.value = item;
    await loadFileContent(item);
  }
};

// 加载文件内容
const loadFileContent = async (item: FileItem) => {
  try {
    const filePath = currentPath.value ? `${currentPath.value}/${item.name}` : item.name;
    const content = await fs.value.promises.readFile(filePath, 'utf-8');
    fileContent.value = content;
  } catch (err) {
    fileContent.value = `无法读取文件内容: ${err instanceof Error ? err.message : '未知错误'}`;
  }
};

// 导航到指定路径
const navigateToPath = async (path: string) => {
  currentPath.value = path;
  selectedFile.value = null;
  fileContent.value = '';
  await loadDirectoryContents();
};

// 获取路径到指定索引
const getPathUpTo = (index: number) => {
  return currentPathParts.value.slice(0, index + 1).join('/');
};

// 刷新当前目录
const refreshCurrentDir = () => {
  loadDirectoryContents();
};

// 获取文件图标
const getFileIcon = (filename: string) => {
  const ext = filename.split('.').pop()?.toLowerCase();
  const iconMap: Record<string, string> = {
    'txt': '📄',
    'md': '📝',
    'js': '📜',
    'ts': '📜',
    'json': '📋',
    'html': '🌐',
    'css': '🎨',
    'png': '🖼️',
    'jpg': '🖼️',
    'jpeg': '🖼️',
    'gif': '🖼️',
    'svg': '🖼️',
    'pdf': '📕',
    'doc': '📘',
    'docx': '📘',
    'xls': '📊',
    'xlsx': '📊',
    'zip': '📦',
    'rar': '📦',
    '7z': '📦'
  };
  return iconMap[ext || ''] || '📄';
};

// 获取文件类型
const getFileType = (filename: string) => {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (!ext) return '文件';
  
  const typeMap: Record<string, string> = {
    'txt': '文本文件',
    'md': 'Markdown',
    'js': 'JavaScript',
    'ts': 'TypeScript',
    'json': 'JSON',
    'html': 'HTML',
    'css': 'CSS',
    'png': 'PNG图片',
    'jpg': 'JPEG图片',
    'jpeg': 'JPEG图片',
    'gif': 'GIF图片',
    'svg': 'SVG图片',
    'pdf': 'PDF文档',
    'doc': 'Word文档',
    'docx': 'Word文档',
    'xls': 'Excel表格',
    'xlsx': 'Excel表格',
    'zip': '压缩包',
    'rar': '压缩包',
    '7z': '压缩包'
  };
  return typeMap[ext] || `${ext.toUpperCase()}文件`;
};

// 格式化文件大小
const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// 格式化日期
const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleString('zh-CN');
};

onMounted(() => {
  // 初始化
});
</script>

<style scoped>
.test-runner {
  padding: 25px;
  border: 2px solid #ecf0f1;
  border-radius: 10px;
  margin: 20px 0;
  background: white;
}

h2 {
  color: #34495e;
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.auth-section {
  text-align: center;
  padding: 40px;
  background: #f8f9fa;
  border-radius: 8px;
}

button {
  background: linear-gradient(45deg, #3498db, #2980b9);
  color: white;
  border: none;
  padding: 12px 25px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1em;
  font-weight: bold;
  transition: all 0.3s ease;
  margin: 5px;
}

button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.2);
}

button:disabled {
  background: #bdc3c7;
  cursor: not-allowed;
}

.status-pending { background: #95a5a6; color: white; padding: 4px 8px; border-radius: 4px; }
.status-running { background: #f39c12; color: white; padding: 4px 8px; border-radius: 4px; }
.status-passed { background: #2ecc71; color: white; padding: 4px 8px; border-radius: 4px; }
.status-failed { background: #e74c3c; color: white; padding: 4px 8px; border-radius: 4px; }

.file-browser {
  margin-top: 20px;
}

.path-navigator {
  background: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.path-label {
  font-weight: bold;
  color: #2c3e50;
}

.path-breadcrumb {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.path-breadcrumb span {
  color: #3498db;
}

.path-breadcrumb span.clickable {
  cursor: pointer;
  text-decoration: underline;
}

.path-breadcrumb span.clickable:hover {
  color: #2980b9;
}

.search-section {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.search-input {
  flex: 1;
  padding: 10px;
  border: 2px solid #ecf0f1;
  border-radius: 6px;
  font-size: 14px;
}

.search-input:focus {
  outline: none;
  border-color: #3498db;
}

.refresh-btn {
  padding: 10px 15px;
  background: #27ae60;
}

.file-list {
  border: 1px solid #ecf0f1;
  border-radius: 8px;
  overflow: hidden;
}

.list-header {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1.5fr;
  gap: 15px;
  padding: 12px 15px;
  background: #34495e;
  color: white;
  font-weight: bold;
}

.file-items {
  max-height: 400px;
  overflow-y: auto;
}

.file-item {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1.5fr;
  gap: 15px;
  padding: 12px 15px;
  border-bottom: 1px solid #ecf0f1;
  cursor: pointer;
  transition: background-color 0.2s;
}

.file-item:hover {
  background: #f8f9fa;
}

.file-item.is-directory {
  background: #e8f4fd;
}

.file-item.is-directory:hover {
  background: #d1ecf1;
}

.icon {
  margin-right: 8px;
}

.loading, .empty-state {
  padding: 40px;
  text-align: center;
  color: #7f8c8d;
}

.file-preview {
  margin-top: 20px;
  border: 1px solid #ecf0f1;
  border-radius: 8px;
  overflow: hidden;
}

.file-preview h3 {
  margin: 0;
  padding: 15px;
  background: #34495e;
  color: white;
}

.preview-content {
  padding: 15px;
  max-height: 300px;
  overflow-y: auto;
  background: #f8f9fa;
}

.preview-content pre {
  margin: 0;
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: 'Courier New', monospace;
  font-size: 12px;
}

.preview-loading {
  text-align: center;
  color: #7f8c8d;
}

.error-message {
  background: #f8d7da;
  color: #721c24;
  padding: 15px;
  border-radius: 6px;
  margin-top: 15px;
  border: 1px solid #f5c6cb;
}
</style> 