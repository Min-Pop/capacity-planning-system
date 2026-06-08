/**
 * 机型统计模块
 * 处理机型统计和初始化
 */

const db = require('../../models/database');
const { inferMachineType } = require('./matcher');

/**
 * 获取机型统计
 * @returns {Object}
 */
function getMachineTypeStats() {
  const machineTypes = db.getAllMachineTypes();
  const projects = db.getAllProjects();
  
  const stats = machineTypes.map(mt => {
    const count = projects.filter(p => {
      const inferred = inferMachineType(p.process_name || p.machine_type || '', machineTypes);
      return inferred.machineType === mt.name;
    }).length;

    return {
      id: mt.id,
      name: mt.name,
      category: mt.category,
      is_active: mt.is_active,
      project_count: count
    };
  });
  
  return {
    total: machineTypes.length,
    active: machineTypes.filter(mt => mt.is_active).length,
    details: stats
  };
}

/**
 * 初始化默认机型
 */
function initDefaultMachineTypes() {
  const types = db.getAllMachineTypes();
  
  if (types.length === 0) {
    const defaults = [
      {
        name: '焊接机',
        description: '顶盖/密封钉焊接机',
        keywords: ['焊接', '顶盖焊', '密封钉'],
        category: '焊接设备',
        coefficients: { design: 1.0, purchase: 1.0, machine_install: 1.0, elec_install: 1.0, debug: 1.0 },
        standard_duration: { design: 30, purchase: 45, machine_install: 30, elec_install: 15, debug: 20 }
      },
      {
        name: '叠片机',
        description: '电芯叠片设备',
        keywords: ['叠片'],
        category: '叠片设备',
        coefficients: { design: 1.2, purchase: 1.1, machine_install: 1.3, elec_install: 1.2, debug: 1.4 },
        standard_duration: { design: 35, purchase: 50, machine_install: 40, elec_install: 20, debug: 30 }
      },
      {
        name: '卷绕机',
        description: '电芯卷绕设备',
        keywords: ['卷绕'],
        category: '卷绕设备',
        coefficients: { design: 1.1, purchase: 1.0, machine_install: 1.2, elec_install: 1.1, debug: 1.3 },
        standard_duration: { design: 32, purchase: 45, machine_install: 35, elec_install: 18, debug: 25 }
      },
      {
        name: '注液机',
        description: '电解液注入设备',
        keywords: ['注液'],
        category: '注液设备',
        coefficients: { design: 1.0, purchase: 1.2, machine_install: 1.1, elec_install: 1.0, debug: 1.2 },
        standard_duration: { design: 30, purchase: 55, machine_install: 33, elec_install: 15, debug: 24 }
      },
      {
        name: '封装机',
        description: '电芯封装设备',
        keywords: ['封装', '转接片'],
        category: '封装设备',
        coefficients: { design: 0.9, purchase: 0.9, machine_install: 1.0, elec_install: 0.9, debug: 1.0 },
        standard_duration: { design: 27, purchase: 40, machine_install: 30, elec_install: 14, debug: 20 }
      }
    ];
    
    defaults.forEach(mt => {
      db.createMachineType(mt);
    });
  }
}

module.exports = {
  getMachineTypeStats,
  initDefaultMachineTypes
};
