/**
 * 模板生成模块
 * @module import/template
 */

/**
 * 生成项目导入模板
 * @returns {Object} 模板数据
 */
async function generateProjectTemplate() {
    return {
        headers: [
            'contract_no',
            'customer',
            'region',
            'process_name',
            'machine_type',
            'base',
            'po_date',
            'design_end',
            'purchase_end',
            'machine_install_start',
            'machine_install_end',
            'elec_install_start',
            'elec_install_end',
            'debug_start',
            'debug_end',
            'ship_plan_date',
            'project_code',
            'name',
            'type',
        ],
        sampleData: [
            {
                contract_no: 'DX2409-001',
                customer: 'CATL',
                region: 'IDN-L1-1',
                process_name: '顶盖焊接机',
                machine_type: '焊接机',
                base: '溧阳',
                po_date: '2024-09-01',
            },
        ],
    };
}

/**
 * 记录导入历史
 * @param {Object} params - 历史记录参数
 */
async function logImportHistory(params) {
    const { fileName, type, recordCount, status } = params;
    // 简化实现，实际应该写入数据库
    console.log(`[Import] ${fileName} - ${type} - ${recordCount} records - ${status}`);
}

module.exports = {
    generateProjectTemplate,
    logImportHistory,
};
