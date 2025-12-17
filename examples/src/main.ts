import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { Buffer } from 'buffer'

// @ts-ignore
window.Buffer = Buffer;

// 确保 chai 在全局可用
// @ts-ignore
window.chai = window.chai || {};

createApp(App).mount('#app')
