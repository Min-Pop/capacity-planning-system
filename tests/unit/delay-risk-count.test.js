jest.mock('../../src/models/database', () => ({
    getProjectsForDashboard: jest.fn()
}));

const db = require('../../src/models/database');
const { detectDelayRisks } = require('../../src/services/dashboard/delayRisk');

describe('delay risk counting', () => {
    test('counts one affected project even when it has multiple risk events', () => {
        db.getProjectsForDashboard.mockReturnValue([{
            id: 'snapshot-row-1',
            contract_no: 'JSDX2026-001',
            current_stage: 'machine',
            lifecycle_status: 'active',
            machine_install_start: '2025-01-01',
            machine_install_end: '2025-02-01',
            elec_install_start: '2099-01-01',
            ship_plan_date: '2025-03-01'
        }]);

        const result = detectDelayRisks();

        expect(result.totalRisks).toBeGreaterThan(1);
        expect(result.totalProjectsAtRisk).toBe(1);
    });

    test('does not merge separate unreviewed projects with the same placeholder', () => {
        db.getProjectsForDashboard.mockReturnValue(['a', 'b'].map(id => ({
            id,
            contract_no: '待下单',
            current_stage: 'machine',
            lifecycle_status: 'active',
            ship_plan_date: '2025-03-01'
        })));

        const result = detectDelayRisks({ riskTypes: ['overdue-ship'] });

        expect(result.totalRisks).toBe(2);
        expect(result.totalProjectsAtRisk).toBe(2);
    });
});
