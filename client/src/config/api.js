/**
 * API 配置模块
 * 统一前端 API 基础地址配置
 * 
 * 优先级：
 * 1. VITE_API_URL 环境变量（用于跨域部署时显式指定）
 * 2. 同源 /api（生产环境默认）
 */
export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
