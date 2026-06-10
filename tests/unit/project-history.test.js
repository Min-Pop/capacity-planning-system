const {
    detectChanges,
    matchProjectHistory
} = require('../../src/utils/projectHistory');

describe('project history', () => {
    test('does not mix formal contracts', () => {
        const project = { contract_no: 'JSDX2508-85', process_name: '焊接机' };
        const matches = matchProjectHistory(project, [
            { ...project, week_number: '2026-W17' },
            { ...project, week_number: '2026-W18' },
            { contract_no: 'JSDX2508-86', process_name: '焊接机' }
        ]);

        expect(matches).toHaveLength(2);
    });

    test('uses the stable business key for projects without a formal contract', () => {
        const project = {
            contract_no: '待下单',
            sheet_source: '对内交付计划',
            customer: 'ATL',
            region: 'L1',
            line: 'L1-A',
            process_name: '焊接机',
            batch: 1
        };
        const matches = matchProjectHistory(project, [
            { ...project, week_number: '2026-W17' },
            { ...project, week_number: '2026-W18' },
            { ...project, line: 'L1-B', week_number: '2026-W18' }
        ]);

        expect(matches).toHaveLength(2);
    });

    test('reports changes as previous value to current value', () => {
        const changes = detectChanges(
            { design_end: '2026-04-15' },
            { design_end: '2026-04-10' }
        );

        expect(changes).toEqual([{
            field: 'design_end',
            label: 'BOM',
            oldValue: '2026-04-10',
            newValue: '2026-04-15'
        }]);
    });

    test('detects added and removed dates', () => {
        expect(detectChanges(
            { design_end: '2026-04-15' },
            { design_end: null }
        )[0]).toMatchObject({ oldValue: null, newValue: '2026-04-15' });

        expect(detectChanges(
            { design_end: null },
            { design_end: '2026-04-15' }
        )[0]).toMatchObject({ oldValue: '2026-04-15', newValue: null });
    });
});
