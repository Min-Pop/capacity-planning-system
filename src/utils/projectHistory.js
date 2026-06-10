const {
    getProjectIdentity,
    isFormalContractNo,
    normalizeContractNo
} = require('./projectIdentity');

const HISTORY_FIELDS = [
    ['design_end', 'BOM'],
    ['purchase_end', '齐料'],
    ['machine_install_start', '机装开始'],
    ['machine_install_end', '机装完成'],
    ['elec_install_start', '电装开始'],
    ['elec_install_end', '电装完成'],
    ['debug_start', '调试开始'],
    ['debug_end', '调试完成'],
    ['fat_start', 'FAT开始'],
    ['fat_end', 'FAT完成'],
    ['ship_ready_date', '满足发货'],
    ['ship_plan_date', '计划发货']
];

function detectChanges(current, previous) {
    if (!previous) return [];

    return HISTORY_FIELDS.flatMap(([field, label]) => {
        const oldValue = previous[field] || null;
        const newValue = current[field] || null;
        return oldValue === newValue
            ? []
            : [{ field, label, oldValue, newValue }];
    });
}

function matchProjectHistory(project, projects) {
    const identity = getProjectIdentity(project);
    const contractNo = normalizeContractNo(project.contract_no);

    return projects.filter(candidate => {
        if (getProjectIdentity(candidate) === identity) return true;
        return isFormalContractNo(project.contract_no)
            && isFormalContractNo(candidate.contract_no)
            && normalizeContractNo(candidate.contract_no) === contractNo;
    });
}

module.exports = { detectChanges, matchProjectHistory };
