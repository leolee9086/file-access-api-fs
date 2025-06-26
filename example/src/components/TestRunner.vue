<template>
  <div class="test-runner">
    <h2>
      🤖 自动化测试
      <span :class="`status-${testStatus}`">{{ testStatusText }}</span>
    </h2>
    <p>点击按钮开始测试，并授权访问一个用于测试的 **空目录**。</p>
    <p>所有测试都将在您选择的目录中运行，请确保该目录是安全的测试沙盒。</p>
    
    <button @click="startTests" :disabled="isRunning">
      {{ isRunning ? '测试中...' : '开始自动化测试' }}
    </button>
    
    <!-- Mocha test report will be rendered here -->
    <div id="mocha"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
// 使用配置的别名导入
import * as fs from 'file-access-api';
import 'mocha/mocha.css';

// @ts-ignore
const expect = chai.expect;

const isRunning = ref(false);
const testStatus = ref('pending'); // pending, running, passed, failed
const testStatusText = ref('待定');

// 每次测试前先清除上一次 Mocha 实例
onMounted(() => {
  // 初始化一次，避免后续报错
  // @ts-ignore
  window.mocha = mocha;
});

const startTests = async () => {
  if (isRunning.value) return;

  isRunning.value = true;
  testStatus.value = 'running';
  testStatusText.value = '运行中';

  try {
    // 清空之前的报告
    const mochaContainer = document.getElementById('mocha');
    if(mochaContainer) {
      mochaContainer.innerHTML = '';
    }

    // 重新初始化 Mocha 实例
    // @ts-ignore
    mocha.setup({
      ui: 'bdd',
      cleanReferencesAfterRun: false
    });

    // 授权
    // @ts-ignore
    const rootHandle = await window.showDirectoryPicker();

    // 定义测试
    defineTests(rootHandle);
    
    // 运行测试
    // @ts-ignore
    const runner = mocha.run();

    runner.on('end', () => {
      isRunning.value = false;
      if (runner.stats && runner.stats.failures > 0) {
        testStatus.value = 'failed';
        testStatusText.value = '失败';
      } else {
        testStatus.value = 'passed';
        testStatusText.value = '通过';
      }
    });

  } catch (error) {
    console.error('获取根目录句柄或测试运行失败:', error);
    alert('测试失败：' + (error instanceof Error ? error.message : String(error)));
    isRunning.value = false;
    testStatus.value = 'failed';
    testStatusText.value = '失败';
  }
};

function defineTests(rootHandle: FileSystemDirectoryHandle) {
  
  describe('File System Access API - 测试套件', () => {

    beforeEach(async () => {
      // 在每个测试前清理测试目录
      // 注意: 这仍然是一个危险操作。确保句柄正确。
      // @ts-ignore
      for await (const name of rootHandle.keys()) {
        // @ts-ignore
        await rootHandle.removeEntry(name, { recursive: true });
      }
    });

    describe('文件操作 (fs.promises)', () => {
      it('应该能成功写入和读取UTF-8文件', async () => {
        const filePath = 'test.txt';
        const fileContent = 'Hello, 织! 👋';

        await fs.promises.writeFile(filePath, fileContent);
        const content = await fs.promises.readFile(filePath, 'utf-8');
        
        expect(content).to.equal(fileContent);
      });

      it('应该能成功写入和读取Buffer', async () => {
        const filePath = 'test.bin';
        const data = new Uint8Array([1, 2, 3, 4, 5]);
        
        await fs.promises.writeFile(filePath, data);
        const bufferContent = await fs.promises.readFile(filePath);

        expect(bufferContent).to.be.instanceOf(Buffer);
        expect(bufferContent.length).to.equal(5);
        expect(bufferContent[0]).to.equal(1);
      });
    });

    describe('目录操作 (fs.promises)', () => {
      it('应该能成功创建单级目录', async () => {
        const dirPath = 'new-dir';
        await fs.promises.mkdir(dirPath);
        
        // 验证：尝试获取句柄，不报错即为成功
        const handle = await fs.promises.stat(dirPath);
        expect(handle.isDirectory()).to.be.true;
      });

      it('应该能使用 recursive 选项创建多级目录', async () => {
        const dirPath = 'level1/level2/level3';
        await fs.promises.mkdir(dirPath, { recursive: true });

        const handle = await fs.promises.stat(dirPath);
        expect(handle.isDirectory()).to.be.true;
      });
    });

  });
}

</script>

<style scoped>
.test-runner {
  padding: 25px;
  border: 2px solid #ecf0f1;
  border-radius: 10px;
  margin: 20px 0;
}
h2 {
  color: #34495e;
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  gap: 10px;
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
button:disabled {
  background: #bdc3c7;
  cursor: not-allowed;
}
.status-pending { background: #95a5a6; color: white; }
.status-running { background: #f39c12; color: white; }
.status-passed { background: #2ecc71; color: white; }
.status-failed { background: #e74c3c; color: white; }
.status-pending, .status-running, .status-passed, .status-failed {
  padding: 5px 10px;
  border-radius: 20px;
  font-size: 0.8em;
  font-weight: bold;
}
</style> 