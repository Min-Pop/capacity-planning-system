/**
 * 周报页面 - 数据处理器
 * 负责数据分组、筛选、排序
 */

const WeeklyDataProcessor = {
    /**
     * 按项目分组
     * 使用 contract_no + customer + region + process_name 作为唯一键
     */
    groupProjects(added, removed, changed) {
        const projectGroups = new Map();
        
        const addToGroup = (proj, type) => {
            const key = `${proj.contract_no || ''}|${proj.customer || ''}|${proj.region || ''}|${proj.process_name || ''}`;
            
            if (!projectGroups.has(key)) {
                projectGroups.set(key, {
                    customer: proj.customer || '-',
                    region: proj.region || '-',
                    base: proj.base || '-',
                    contract_no: proj.contract_no || '-',
                    process_name: proj.process_name || '-',
                    types: new Set(),
                    changes: [],
                    proj: proj
                });
            }
            
            const group = projectGroups.get(key);
            group.types.add(type);
            
            if (type === 'changed' && proj.node_changes) {
                proj.node_changes.forEach(node => {
                    group.changes.push({
                        name: node.field,
                        oldDate: node.old_date,
                        newDate: node.new_date,
                        isDelayed: node.type === 'delayed',
                        days: node.days
                    });
                });
            }
        };
        
        added.forEach(p => addToGroup(p, 'added'));
        removed.forEach(p => addToGroup(p, 'removed'));
        changed.forEach(p => addToGroup(p, 'changed'));
        
        return Array.from(projectGroups.values());
    },
    
    /**
     * 应用筛选
     */
    filterProjects(groups, filters) {
        const {
            selectedTypes = [],
            selectedCustomers = [],
            selectedBases = [],
            selectedRegions = [],
            selectedContracts = [],
            selectedProcesses = [],
            selectedPhases = [],
            searchText = ''
        } = filters;
        
        const hasActiveFilter = selectedTypes.length > 0 || 
            selectedCustomers.length > 0 || 
            selectedBases.length > 0 || 
            selectedRegions.length > 0 || 
            selectedContracts.length > 0 || 
            selectedProcesses.length > 0 || 
            searchText;
        
        if (!hasActiveFilter) return groups;
        
        return groups.filter(group => {
            // 类型筛选
            if (selectedTypes.length > 0) {
                const hasType = selectedTypes.some(type => {
                    if (type === 'added') return group.types.has('added');
                    if (type === 'removed') return group.types.has('removed');
                    if (type === 'delayed') return group.changes.some(c => c.isDelayed);
                    if (type === 'advanced') return group.changes.some(c => !c.isDelayed);
                    return false;
                });
                if (!hasType) return false;
            }
            
            // 其他字段筛选
            if (selectedCustomers.length > 0 && !selectedCustomers.includes(group.customer)) return false;
            if (selectedBases.length > 0 && !selectedBases.includes(group.base)) return false;
            if (selectedRegions.length > 0 && !selectedRegions.includes(group.region)) return false;
            if (selectedContracts.length > 0 && !selectedContracts.includes(group.contract_no)) return false;
            if (selectedProcesses.length > 0 && !selectedProcesses.includes(group.process_name)) return false;
            
            // 阶段筛选（检查项目的变化中是否包含选中的阶段）
            if (selectedPhases.length > 0) {
                const hasPhase = group.changes.some(c => selectedPhases.includes(c.name));
                if (!hasPhase) return false;
            }
            
            // 搜索
            if (searchText) {
                const search = searchText.toLowerCase();
                const matchContract = group.contract_no.toLowerCase().includes(search);
                const matchProcess = group.process_name.toLowerCase().includes(search);
                if (!matchContract && !matchProcess) return false;
            }
            
            return true;
        });
    },
    
    /**
     * 排序项目
     * 移除的放最后
     */
    sortProjects(groups) {
        return [...groups].sort((a, b) => {
            const aIsRemoved = a.types.has('removed');
            const bIsRemoved = b.types.has('removed');
            
            if (aIsRemoved && !bIsRemoved) return 1;
            if (!aIsRemoved && bIsRemoved) return -1;
            if (aIsRemoved && bIsRemoved) {
                const cmpCustomer = b.customer.localeCompare(a.customer);
                if (cmpCustomer !== 0) return cmpCustomer;
                return b.region.localeCompare(a.region);
            }
            return 0;
        });
    },
    
    /**
     * 统计变化数量
     */
    countChanges(changed) {
        let delayed = 0;
        let advanced = 0;
        
        changed.forEach(c => {
            if (c.node_changes) {
                c.node_changes.forEach(node => {
                    if (node.type === 'delayed') delayed++;
                    else if (node.type === 'advanced') advanced++;
                });
            }
        });
        
        return { delayed, advanced };
    },
    
    /**
     * 生成筛选选项
     */
    generateFilterOptions(added, removed, changed) {
        const allProjects = [...added, ...removed, ...changed];
        
        const extractUnique = (field) => [...new Set(allProjects.map(p => p[field]).filter(Boolean))].sort();
        
        // 提取所有阶段（从变化项目中）
        const phases = new Set();
        changed.forEach(c => {
            if (c.node_changes) {
                c.node_changes.forEach(node => {
                    if (node.field) phases.add(node.field);
                });
            }
        });
        
        return {
            customers: extractUnique('customer'),
            bases: extractUnique('base'),
            regions: extractUnique('region'),
            contracts: extractUnique('contract_no'),
            processes: extractUnique('process_name'),
            phases: [...phases].sort()
        };
    },
    
    /**
     * 阶段字段映射（英文 -> 中文）
     */
    phaseFieldMap: {
        'design_end': 'BOM清单',
        'machine_install_start': '机装开始',
        'machine_install_end': '机装完成',
        'elec_install_start': '电装开始',
        'elec_install_end': '电装完成',
        'debug_end': '调试完成',
        'ship_plan_date': '出货计划'
    },
    
    /**
     * 中文到英文的反向映射
     */
    phaseFieldMapReverse: {
        'BOM清单': 'design_end',
        '机装开始': 'machine_install_start',
        '机装完成': 'machine_install_end',
        '电装开始': 'elec_install_start',
        '电装完成': 'elec_install_end',
        '调试完成': 'debug_end',
        '出货': 'ship_plan_date',
        '出货计划': 'ship_plan_date'
    },
    
    /**
     * 获取阶段显示名
     * 支持英文和中文输入
     */
    getPhaseDisplayName(field) {
        // 如果是英文，直接映射为中文
        if (this.phaseFieldMap[field]) {
            return this.phaseFieldMap[field];
        }
        // 如果已经是中文，直接返回
        if (Object.values(this.phaseFieldMap).includes(field)) {
            return field;
        }
        // 未知情况返回原值
        return field || '未知';
    }
};

// 兼容模块导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WeeklyDataProcessor;
}
