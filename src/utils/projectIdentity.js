function normalizeIdentityPart(value) {
    return String(value ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
}

function normalizeContractNo(value) {
    return normalizeIdentityPart(value).replace(/\s+/g, '');
}

const NON_CONTRACT_VALUES = new Set([
    '',
    '/',
    '\u5f85\u4e0b\u5355',
    '\u672a\u8bc4\u5ba1',
    '\u7533\u8bf7\u4e2d',
    '\u672a\u4e0b\u5355',
    '\u6682\u65e0'
]);

function isFormalContractNo(value) {
    const contractNo = normalizeContractNo(value);

    if (NON_CONTRACT_VALUES.has(contractNo)) {
        return false;
    }

    return /[A-Z]/.test(contractNo)
        && /\d/.test(contractNo)
        && /^[A-Z0-9._/-]+$/.test(contractNo);
}

function getUnreviewedProjectKey(project) {
    return [
        project.sheet_source,
        project.customer,
        project.region,
        project.line,
        project.process_name,
        project.batch
    ].map(normalizeIdentityPart).join('|');
}

function getProjectIdentity(project) {
    if (isFormalContractNo(project.contract_no)) {
        return `contract:${normalizeContractNo(project.contract_no)}`;
    }

    return `unreviewed:${getUnreviewedProjectKey(project)}`;
}

function buildCurrentProjectSet(projects, latestWeek) {
    const latestProjects = projects.filter(project => project.week_number === latestWeek);
    const latestContracts = new Set(
        latestProjects
            .filter(project => isFormalContractNo(project.contract_no))
            .map(project => normalizeContractNo(project.contract_no))
    );
    const shippedByContract = new Map();

    projects.forEach(project => {
        if (project.week_number === latestWeek || !isFormalContractNo(project.contract_no)) return;

        const contractNo = normalizeContractNo(project.contract_no);
        if (latestContracts.has(contractNo)) return;

        const existing = shippedByContract.get(contractNo);
        if (!existing || (project.week_number || '').localeCompare(existing.week_number || '') > 0) {
            shippedByContract.set(contractNo, project);
        }
    });

    return {
        active: latestProjects,
        shipped: Array.from(shippedByContract.values())
    };
}

module.exports = {
    normalizeContractNo,
    isFormalContractNo,
    getUnreviewedProjectKey,
    getProjectIdentity,
    buildCurrentProjectSet
};
