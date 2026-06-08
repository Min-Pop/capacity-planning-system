const { calculateStage } = require('../../src/utils/stageUtils');

describe('planned stage calculation', () => {
    const referenceDate = new Date('2026-06-08T12:00:00+08:00');

    test('uses the latest reached planned milestone', () => {
        expect(calculateStage({
            po_date: '2026-01-01',
            design_end: '2026-02-01',
            machine_install_start: '2026-05-01',
            machine_install_end: '2026-06-01',
            elec_install_start: '2026-06-03',
            elec_install_end: '2026-06-30'
        }, referenceDate)).toBe('elec');
    });

    test('does not advance to purchase before design completion', () => {
        expect(calculateStage({
            po_date: '2026-05-01',
            design_end: '2026-06-20'
        }, referenceDate)).toBe('design');
    });

    test('keeps projects with a BOM date more than 30 days away pending design', () => {
        expect(calculateStage({
            design_end: '2026-07-09'
        }, referenceDate)).toBe('pending_design');
    });

    test('treats a BOM date exactly 30 days away as design in progress', () => {
        expect(calculateStage({
            design_end: '2026-07-08'
        }, referenceDate)).toBe('design');
    });

    test('keeps projects without a BOM date pending design', () => {
        expect(calculateStage({
            po_date: '2026-05-01'
        }, referenceDate)).toBe('pending_design');
    });

    test('does not treat an overdue ship plan as proof of shipment', () => {
        expect(calculateStage({
            po_date: '2026-01-01',
            debug_end: '2026-06-01',
            fat_start: '2026-06-02',
            fat_end: '2026-06-20',
            ship_plan_date: '2026-06-05'
        }, referenceDate)).toBe('fat');
    });

    test('marks a contract missing from the latest snapshot as shipped', () => {
        expect(calculateStage({
            lifecycle_status: 'shipped',
            ship_plan_date: '2026-05-01'
        }, referenceDate)).toBe('done');
    });

    test('keeps a project without a BOM plan pending design', () => {
        expect(calculateStage({
            po_date: '2026-07-01'
        }, referenceDate)).toBe('pending_design');
    });
});
