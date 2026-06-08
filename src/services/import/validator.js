/**
 * 数据验证模块
 * @module import/validator
 */

/**
 * 验证项目数据
 * @param {Object} data - 项目数据
 * @returns {Object} 验证结果
 */
function validateProjectData(data) {
    const errors = [];

    // 必填字段验证
    if (!data.contract_no) {
        errors.push('合同号不能为空');
    }

    if (!data.customer) {
        errors.push('客户名称不能为空');
    }

    if (!data.process_name) {
        errors.push('工序名称不能为空');
    }

    // 日期逻辑验证
    if (data.design_end && data.purchase_end) {
        if (new Date(data.design_end) > new Date(data.purchase_end)) {
            errors.push('BOM归档日期不能晚于齐料日期');
        }
    }

    if (data.machine_install_start && data.machine_install_end) {
        if (new Date(data.machine_install_start) > new Date(data.machine_install_end)) {
            errors.push('机装开始日期不能晚于机装完成日期');
        }
    }

    if (data.elec_install_start && data.elec_install_end) {
        if (new Date(data.elec_install_start) > new Date(data.elec_install_end)) {
            errors.push('电装开始日期不能晚于电装完成日期');
        }
    }

    if (data.debug_start && data.debug_end) {
        if (new Date(data.debug_start) > new Date(data.debug_end)) {
            errors.push('调试开始日期不能晚于调试完成日期');
        }
    }

    // 阶段顺序验证
    if (data.machine_install_start && data.elec_install_start) {
        if (new Date(data.machine_install_start) > new Date(data.elec_install_start)) {
            errors.push('电装开始日期不能早于机装开始日期');
        }
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

/**
 * 验证日期
 * @param {Object} data - 数据对象
 * @returns {Object} 验证结果
 */
function validateDates(data) {
    const errors = [];
    const { start_date, end_date } = data;

    if (start_date && !isValidDate(start_date)) {
        errors.push('开始日期格式无效');
    }

    if (end_date && !isValidDate(end_date)) {
        errors.push('结束日期格式无效');
    }

    if (start_date && end_date) {
        if (new Date(start_date) > new Date(end_date)) {
            errors.push('结束日期不能早于开始日期');
        }
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

/**
 * 验证日期是否有效
 * @param {string} dateStr - 日期字符串
 * @returns {boolean}
 */
function isValidDate(dateStr) {
    if (!dateStr || dateStr === 'invalid-date') return false;
    const d = new Date(dateStr);
    return !isNaN(d.getTime());
}

/**
 * 验证产能
 * @param {Object} data - 数据对象
 * @returns {Object} 验证结果
 */
function validateCapacity(data) {
    const errors = [];

    if (data.capacity !== undefined) {
        if (isNaN(data.capacity) || Number(data.capacity) <= 0) {
            errors.push('产能必须是正数');
        }
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

module.exports = {
    validateProjectData,
    validateDates,
    validateCapacity,
    isValidDate,
};
