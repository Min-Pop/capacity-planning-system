/**
 * 机型服务 Barrel 导出
 * @module machineType
 */

const {
  getAllMachineTypes,
  getMachineTypeById,
  getMachineTypeByName,
  createMachineType,
  updateMachineType,
  deleteMachineType,
  updateCoefficients
} = require('./crud');

const { getMachineTypeStats, initDefaultMachineTypes } = require('./stats');

module.exports = {
  // CRUD
  getAllMachineTypes,
  getMachineTypeById,
  getMachineTypeByName,
  createMachineType,
  updateMachineType,
  deleteMachineType,
  updateCoefficients,
  
  // 统计
  getMachineTypeStats,
  initDefaultMachineTypes
};
