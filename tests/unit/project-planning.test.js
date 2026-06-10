const { buildProjectSetAtWeek } = require('../../src/models/database');

describe('project planning set', () => {
    test('merges missing historical formal contracts as shipped at the target week', () => {
        const projects = [
            { id: 'old-active', week_number: '2026-W17', contract_no: 'HT2026-001' },
            { id: 'old-shipped', week_number: '2026-W17', contract_no: 'PO-2026-002' },
            { id: 'target-active', week_number: '2026-W18', contract_no: 'HT2026-001' },
            { id: 'future-project', week_number: '2026-W19', contract_no: 'PO-2026-002' }
        ];

        const result = buildProjectSetAtWeek(projects, '2026-W18');

        expect(result.active.map(project => project.id)).toEqual(['target-active']);
        expect(result.shipped.map(project => project.id)).toEqual(['old-shipped']);
    });

    test('uses the latest historical row before the target week for shipped contracts', () => {
        const projects = [
            { id: 'week-16', week_number: '2026-W16', contract_no: 'HT2026-003' },
            { id: 'week-17', week_number: '2026-W17', contract_no: 'HT2026-003' },
            { id: 'target-placeholder', week_number: '2026-W18', contract_no: '\u5f85\u4e0b\u5355' }
        ];

        const result = buildProjectSetAtWeek(projects, '2026-W18');

        expect(result.shipped.map(project => project.id)).toEqual(['week-17']);
        expect(result.active.map(project => project.id)).toEqual(['target-placeholder']);
    });
});
