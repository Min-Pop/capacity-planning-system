/**
 * API 基础配置模块
 * 统一配置 API 基础 URL，避免各页面重复硬编码
 * 
 * 优先级：
 * 1. 环境变量 VITE_API_URL（用于跨域部署时显式覆盖）
 * 2. 默认使用同源 /api（生产环境推荐）
 */
export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
