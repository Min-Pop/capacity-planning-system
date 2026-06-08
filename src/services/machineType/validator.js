/**
 * 机型验证模块
 * 处理机型数据验证
 */

/**
 * 验证系数
 * @param {Object} data - 数据对象
 */
function validateCoefficients(data) {
  if (!data.coefficients) return;
  
  const stages = ['design', 'purchase', 'machine_install', 'elec_install', 'debug'];
  
  for (const stage of stages) {
    const value = data.coefficients[stage];
    if (value !== undefined) {
      const num = parseFloat(value);
      if (isNaN(num) || num < 0.1 || num > 10) {
        throw new Error(`${stage} 系数必须在 0.1 - 10 之间`);
      }
    }
  }
}

module.exports = {
  validateCoefficients
};
