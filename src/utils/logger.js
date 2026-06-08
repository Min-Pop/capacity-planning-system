/**
 * 简单日志工具
 * 生产环境只输出错误，开发环境输出所有
 */

const isDev = process.env.NODE_ENV !== 'production';

module.exports = {
  info: (...args) => isDev && console.log(...args),
  warn: (...args) => isDev && console.warn(...args),
  error: (...args) => console.error(...args),
  debug: (...args) => isDev && console.log(...args)
};
