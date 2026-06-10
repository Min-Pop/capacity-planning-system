const {
    normalizeContractNo,
    isFormalContractNo,
    getProjectIdentity,
    buildCurrentProjectSet
} = require('../../src/utils/projectIdentity');

describe('project identity', () => {
    test.each([
        'DX2508-39HZ',
        'JSDX2508-85',
        'AB12DX2026-001',
        'HT2026-001',
        'PO_2026/123',
        'CN.2026-88'
    ])('recognizes formal contract %s', contractNo => {
        expect(isFormalContractNo(contractNo)).toBe(true);
    });

    test.each([
        '\u5f85\u4e0b\u5355',
        '\u672a\u8bc4\u5ba1',
        '\u7533\u8bf7\u4e2d',
        '\u672a\u4e0b\u5355',
        '\u6682\u65e0',
        'ONLYLETTERS',
        '123456',
        'HT#2026'
    ])('rejects placeholder or malformed contract %s', contractNo => {
        expect(isFormalContractNo(contractNo)).toBe(false);
    });

    test.each(['待下单', '未评审', '申请中', '/', '', null])(
        'rejects non-contract value %s',
        contractNo => {
            expect(isFormalContractNo(contractNo)).toBe(false);
        }
    );

    test('normalizes formal contracts as the unique identity', () => {
        expect(normalizeContractNo(' jsdx2508-85 ')).toBe('JSDX2508-85');
        expect(getProjectIdentity({ contract_no: ' jsdx2508-85 ' }))
            .toBe('contract:JSDX2508-85');
    });

    test('uses a stable business key for unreviewed projects', () => {
        const first = {
            contract_no: '待下单',
            sheet_source: '对内交付计划',
            customer: 'ATL',
            region: 'L1',
            line: 'L1-A',
            process_name: '顶盖焊接机',
            batch: 1,
            seq_no: 10
        };
        const reordered = { ...first, seq_no: 99 };

        expect(getProjectIdentity(reordered)).toBe(getProjectIdentity(first));
    });

    test('keeps separate unreviewed projects on different lines', () => {
        const base = {
            contract_no: '待下单',
            sheet_source: '对内交付计划',
            customer: 'CATL',
            region: 'EU3-1-L1',
            process_name: '顶盖焊接机',
            batch: 1
        };

        expect(getProjectIdentity({ ...base, line: 'EU3-1-L1-A' }))
            .not.toBe(getProjectIdentity({ ...base, line: 'EU3-1-L1-B' }));
    });

    test('keeps latest unreviewed rows and marks missing formal contracts as shipped', () => {
        const projects = [
            { id: 'old-active', week_number: '2026-W17', contract_no: 'DX001' },
            { id: 'old-shipped', week_number: '2026-W17', contract_no: 'JSDX002' },
            { id: 'old-unreviewed', week_number: '2026-W17', contract_no: '待下单' },
            { id: 'new-active', week_number: '2026-W18', contract_no: 'DX001' },
            { id: 'new-unreviewed', week_number: '2026-W18', contract_no: '待下单' }
        ];

        const result = buildCurrentProjectSet(projects, '2026-W18');

        expect(result.active.map(project => project.id)).toEqual(['new-active', 'new-unreviewed']);
        expect(result.shipped.map(project => project.id)).toEqual(['old-shipped']);
    });
});
