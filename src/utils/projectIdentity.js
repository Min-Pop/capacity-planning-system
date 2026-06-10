function normalizeIdentityPart(value) {
    return String(value ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
}

function normalizeContractNo(value) {
    return normalizeIdentityPart(value).replace(/\s+/g, '');
}

function isFormalContractNo(value) {
    const contractNo = normalizeContractNo(value);
    // 支持合同号中横杠出现在 DX 前后，要求 DX 后至少有一个有效字符
    return /^[A-Z0-9-]*DX[A-Z0-9-]+$/.test(contractNo);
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

function compareWeekNumbers(a, b) {
    // 将周次字符串如 "2026-W13" 解析为数值进行比较，避免字符串排序问题
    const parse = (week) => {
        const match = String(week || '').match(/(\d{4})-W(\d+)/i);
        if (match) {
            return parseInt(match[1], 10) * 100 + parseInt(match[2], 10);
        }
        return String(week || '');
    };
    const pa = parse(a);
    const pb = parse(b);
    if (typeof pa === 'number' && typeof pb === 'number') {
        return pa - pb;
    }
    return String(a || '').localeCompare(String(b || ''));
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
        if (!existing || compareWeekNumbers(project.week_number, existing.week_number) > 0) {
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
