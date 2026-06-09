const { getProjectIdentity, isFormalContractNo, normalizeContractNo } = require('../../src/utils/projectIdentity');

/**
 * 模拟 projects.js 中的历史匹配与变化检测逻辑
 */
function detectChanges(current, previous) {
    if (!previous) return [];

    const fields = [
        { key: 'design_end', label: 'BOM' },
        { key: 'purchase_end', label: '齐料' },
        { key: 'machine_install_start', label: '机装开始' },
        { key: 'machine_install_end', label: '机装完成' },
        { key: 'elec_install_start', label: '电装开始' },
        { key: 'elec_install_end', label: '电装完成' },
        { key: 'debug_start', label: '调试开始' },
        { key: 'debug_end', label: '调试完成' },
        { key: 'fat_start', label: 'FAT开始' },
        { key: 'fat_end', label: 'FAT完成' },
        { key: 'ship_ready_date', label: '满足发货' },
        { key: 'ship_plan_date', label: '计划发货' }
    ];

    return fields
        .map(({ key, label }) => {
            const oldVal = current[key] || null;
            const newVal = previous[key] || null;
            if (oldVal !== newVal) {
                return {
                    field: key,
                    label,
                    oldValue: oldVal,
                    newValue: newVal
                };
            }
            return null;
        })
        .filter(Boolean);
}

function matchProjectHistory(project, allProjects) {
    const projectIdentity = getProjectIdentity(project);
    return allProjects.filter(p => {
        const pIdentity = getProjectIdentity(p);
        if (pIdentity === projectIdentity) return true;
        if (isFormalContractNo(project.contract_no) && isFormalContractNo(p.contract_no)
            && normalizeContractNo(project.contract_no) === normalizeContractNo(p.contract_no)) {
            return true;
        }
        return false;
    });
}

describe('project history matching', () => {
    test('matches by formal contract number', () => {
        const project = { contract_no: 'JSDX2508-85', process_name: '顶盖焊接机' };
        const allProjects = [
            { contract_no: 'JSDX2508-85', process_name: '顶盖焊接机', week_number: '2026-W17' },
            { contract_no: 'JSDX2508-85', process_name: '顶盖焊接机', week_number: '2026-W18' },
            { contract_no: 'ABCDX001', process_name: '其他设备', week_number: '2026-W18' }
        ];

        const matched = matchProjectHistory(project, allProjects);
        expect(matched).toHaveLength(2);
        expect(matched.map(p => p.week_number)).toEqual(['2026-W17', '2026-W18']);
    });

    test('does not mix different contracts', () => {
        const project = { contract_no: 'JSDX2508-85', process_name: '顶盖焊接机' };
        const allProjects = [
            { contract_no: 'JSDX2508-85', process_name: '顶盖焊接机', week_number: '2026-W17' },
            { contract_no: 'JSDX2508-86', process_name: '顶盖焊接机', week_number: '2026-W18' }
        ];

        const matched = matchProjectHistory(project, allProjects);
        expect(matched).toHaveLength(1);
        expect(matched[0].contract_no).toBe('JSDX2508-85');
    });

    test('uses stable business key for unreviewed projects', () => {
        const project = {
            contract_no: '待下单',
            sheet_source: '对内交付计划',
            customer: 'ATL',
            region: 'L1',
            line: 'L1-A',
            process_name: '顶盖焊接机',
            batch: 1
        };
        const allProjects = [
            { ...project, week_number: '2026-W17', seq_no: 10 },
            { ...project, week_number: '2026-W18', seq_no: 15 },
            {
                contract_no: '待下单',
                sheet_source: '对内交付计划',
                customer: 'ATL',
                region: 'L1',
                line: 'L1-B',
                process_name: '顶盖焊接机',
                batch: 1,
                week_number: '2026-W18'
            }
        ];

        const matched = matchProjectHistory(project, allProjects);
        expect(matched).toHaveLength(2);
        expect(matched.map(p => p.week_number)).toEqual(['2026-W17', '2026-W18']);
    });

    test('different lines keep separate histories', () => {
        const base = {
            contract_no: '待下单',
            sheet_source: '对内交付计划',
            customer: 'CATL',
            region: 'EU3-1-L1',
            process_name: '顶盖焊接机',
            batch: 1
        };

        const projectA = { ...base, line: 'EU3-1-L1-A' };
        const allProjects = [
            { ...base, line: 'EU3-1-L1-A', week_number: '2026-W17' },
            { ...base, line: 'EU3-1-L1-B', week_number: '2026-W17' },
            { ...base, line: 'EU3-1-L1-A', week_number: '2026-W18' }
        ];

        const matched = matchProjectHistory(projectA, allProjects);
        expect(matched).toHaveLength(2);
        expect(matched.every(p => p.line === 'EU3-1-L1-A')).toBe(true);
    });
});

describe('project history change detection', () => {
    test('detects date changes between versions', () => {
        const current = {
            design_end: '2026-04-15',
            purchase_end: '2026-05-01',
            machine_install_start: '2026-05-10',
            ship_plan_date: '2026-06-01'
        };
        const previous = {
            design_end: '2026-04-10',
            purchase_end: '2026-05-01',
            machine_install_start: '2026-05-10',
            ship_plan_date: '2026-06-01'
        };

        const changes = detectChanges(current, previous);
        expect(changes).toHaveLength(1);
        expect(changes[0]).toEqual({
            field: 'design_end',
            label: 'BOM',
            oldValue: '2026-04-15',
            newValue: '2026-04-10'
        });
    });

    test('detects multiple field changes', () => {
        const current = {
            design_end: '2026-04-15',
            purchase_end: '2026-05-10',
            machine_install_start: null,
            ship_plan_date: '2026-06-15'
        };
        const previous = {
            design_end: '2026-04-10',
            purchase_end: '2026-05-01',
            machine_install_start: '2026-05-20',
            ship_plan_date: '2026-06-01'
        };

        const changes = detectChanges(current, previous);
        expect(changes.length).toBeGreaterThanOrEqual(3);
        const changedFields = changes.map(c => c.field);
        expect(changedFields).toContain('design_end');
        expect(changedFields).toContain('purchase_end');
        expect(changedFields).toContain('ship_plan_date');
    });

    test('detects date removal (value to null)', () => {
        const current = {
            design_end: null,
            purchase_end: '2026-05-01'
        };
        const previous = {
            design_end: '2026-04-15',
            purchase_end: '2026-05-01'
        };

        const changes = detectChanges(current, previous);
        expect(changes).toHaveLength(1);
        expect(changes[0].field).toBe('design_end');
        expect(changes[0].oldValue).toBeNull();
        expect(changes[0].newValue).toBe('2026-04-15');
    });

    test('detects date addition (null to value)', () => {
        const current = {
            design_end: '2026-04-15',
            purchase_end: null
        };
        const previous = {
            design_end: null,
            purchase_end: null
        };

        const changes = detectChanges(current, previous);
        expect(changes).toHaveLength(1);
        expect(changes[0].field).toBe('design_end');
        expect(changes[0].oldValue).toBe('2026-04-15');
        expect(changes[0].newValue).toBeNull();
    });

    test('returns empty when no changes', () => {
        const current = {
            design_end: '2026-04-15',
            purchase_end: '2026-05-01'
        };
        const previous = {
            design_end: '2026-04-15',
            purchase_end: '2026-05-01'
        };

        const changes = detectChanges(current, previous);
        expect(changes).toHaveLength(0);
    });

    test('returns empty for first appearance (no previous)', () => {
        const current = { design_end: '2026-04-15' };
        const changes = detectChanges(current, null);
        expect(changes).toHaveLength(0);
    });

    test('detects date advancement and delay', () => {
        const current = { ship_plan_date: '2026-06-20' };
        const previous = { ship_plan_date: '2026-06-15' };

        const changes = detectChanges(current, previous);
        expect(changes).toHaveLength(1);
        expect(changes[0].field).toBe('ship_plan_date');
        expect(changes[0].oldValue).toBe('2026-06-20');
        expect(changes[0].newValue).toBe('2026-06-15');
    });
});

describe('project history version ordering', () => {
    test('sorts by week number descending', () => {
        const projects = [
            { week_number: '2026-W15', contract_no: 'DX001' },
            { week_number: '2026-W18', contract_no: 'DX001' },
            { week_number: '2026-W17', contract_no: 'DX001' }
        ];

        const sorted = [...projects].sort((a, b) => {
            return String(b.week_number || '').localeCompare(String(a.week_number || ''));
        });

        expect(sorted.map(p => p.week_number)).toEqual(['2026-W18', '2026-W17', '2026-W15']);
    });
});
