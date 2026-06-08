/**
 * 文件工具模块
 * 处理文件临时存储和清�?
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

/**
 * 保存临时文件
 * @param {Buffer} buffer - 文件内容
 * @param {string} originalName - 原始文件�?
 * @returns {Promise<string>} 临时文件路径
 */
async function saveTempFile(buffer, originalName) {
  const tempDir = os.tmpdir();
  const tempName = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}${path.extname(originalName)}`;
  const tempPath = path.join(tempDir, tempName);
  
  await fs.promises.writeFile(tempPath, buffer);
  return tempPath;
}

/**
 * 删除临时文件
 * @param {string} filePath - 文件路径
 * @returns {Promise<void>}
 */
async function deleteTempFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  } catch (error) {
    logger.error('删除临时文件失败:', error);
  }
}

module.exports = {
  saveTempFile,
  deleteTempFile
};
