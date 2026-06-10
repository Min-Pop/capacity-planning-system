const { calculateStage, STAGE_LABELS } = require('../../src/utils/stageUtils');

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

describe('stage coverage — all 10 stages must be reachable', () => {
    const today = new Date('2026-06-08T12:00:00+08:00');

    test('pending_design — no BOM date', () => {
        expect(calculateStage({ po_date: '2026-01-01' }, today)).toBe('pending_design');
    });

    test('design — BOM date > 30 days away', () => {
        expect(calculateStage({ design_end: '2026-07-08' }, today)).toBe('design');
    });

    test('purchase — design completed, no machine start', () => {
        expect(calculateStage({
            design_end: '2026-05-01',
            purchase_end: '2026-05-15'
        }, today)).toBe('purchase');
    });

    test('machine — machine install started, not ended', () => {
        expect(calculateStage({
            design_end: '2026-04-01',
            purchase_end: '2026-04-15',
            machine_install_start: '2026-05-01'
        }, today)).toBe('machine');
    });

    test('elec — elec install started, not ended', () => {
        expect(calculateStage({
            design_end: '2026-04-01',
            purchase_end: '2026-04-15',
            machine_install_start: '2026-05-01',
            machine_install_end: '2026-05-10',
            elec_install_start: '2026-05-15'
        }, today)).toBe('elec');
    });

    test('debug — debug started, not ended', () => {
        expect(calculateStage({
            design_end: '2026-04-01',
            purchase_end: '2026-04-15',
            machine_install_start: '2026-05-01',
            machine_install_end: '2026-05-10',
            elec_install_start: '2026-05-15',
            elec_install_end: '2026-05-20',
            debug_start: '2026-05-25'
        }, today)).toBe('debug');
    });

    test('fat — FAT started, not ended', () => {
        expect(calculateStage({
            design_end: '2026-04-01',
            purchase_end: '2026-04-15',
            machine_install_start: '2026-05-01',
            machine_install_end: '2026-05-10',
            elec_install_start: '2026-05-15',
            elec_install_end: '2026-05-20',
            debug_start: '2026-05-25',
            debug_end: '2026-06-01',
            fat_start: '2026-06-02'
        }, today)).toBe('fat');
    });

    test('ship — ship_ready_date reached', () => {
        expect(calculateStage({
            design_end: '2026-04-01',
            purchase_end: '2026-04-15',
            machine_install_start: '2026-05-01',
            machine_install_end: '2026-05-10',
            elec_install_start: '2026-05-15',
            elec_install_end: '2026-05-20',
            debug_start: '2026-05-25',
            debug_end: '2026-06-01',
            fat_start: '2026-06-02',
            fat_end: '2026-06-05',
            ship_ready_date: '2026-06-06'
        }, today)).toBe('ship');
    });

    test('packing — FAT done but not ready to ship', () => {
        expect(calculateStage({
            design_end: '2026-04-01',
            purchase_end: '2026-04-15',
            machine_install_start: '2026-05-01',
            machine_install_end: '2026-05-10',
            elec_install_start: '2026-05-15',
            elec_install_end: '2026-05-20',
            debug_start: '2026-05-25',
            debug_end: '2026-06-01',
            fat_start: '2026-06-02',
            fat_end: '2026-06-05'
        }, today)).toBe('packing');
    });

    test('done — lifecycle_status shipped', () => {
        expect(calculateStage({
            lifecycle_status: 'shipped',
            ship_plan_date: '2026-06-05'
        }, today)).toBe('done');
    });
});

describe('mutual exclusivity — every project lands in exactly one stage', () => {
    const today = new Date('2026-06-08T12:00:00+08:00');

    const allStages = Object.keys(STAGE_LABELS);

    test('all defined stages are reachable by at least one project shape', () => {
        const projects = [
            { po_date: '2026-01-01' },                                                    // pending_design
            { design_end: '2026-07-08' },                                                   // design
            { design_end: '2026-05-01', purchase_end: '2026-05-15' },                       // purchase
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01' }, // machine
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01', machine_install_end: '2026-05-10', elec_install_start: '2026-05-15' }, // elec
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01', machine_install_end: '2026-05-10', elec_install_start: '2026-05-15', elec_install_end: '2026-05-20', debug_start: '2026-05-25' }, // debug
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01', machine_install_end: '2026-05-10', elec_install_start: '2026-05-15', elec_install_end: '2026-05-20', debug_start: '2026-05-25', debug_end: '2026-06-01', fat_start: '2026-06-02' }, // fat
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01', machine_install_end: '2026-05-10', elec_install_start: '2026-05-15', elec_install_end: '2026-05-20', debug_start: '2026-05-25', debug_end: '2026-06-01', fat_start: '2026-06-02', fat_end: '2026-06-05' }, // packing
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01', machine_install_end: '2026-05-10', elec_install_start: '2026-05-15', elec_install_end: '2026-05-20', debug_start: '2026-05-25', debug_end: '2026-06-01', fat_start: '2026-06-02', fat_end: '2026-06-05', ship_ready_date: '2026-06-06' }, // ship
            { lifecycle_status: 'shipped' }                                               // done
        ];

        const reachedStages = new Set(projects.map(p => calculateStage(p, today)));
        for (const stage of allStages) {
            expect(reachedStages.has(stage)).toBe(true);
        }
    });

    test('sum of mutually-exclusive groups equals total projects', () => {
        // Simulate the 7 groups used in DeliveryPlan.jsx cards
        const projects = [
            { po_date: '2026-01-01' },
            { design_end: '2026-07-08' },
            { design_end: '2026-05-01', purchase_end: '2026-05-15' },
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01' },
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01', machine_install_end: '2026-05-10', elec_install_start: '2026-05-15' },
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01', machine_install_end: '2026-05-10', elec_install_start: '2026-05-15', elec_install_end: '2026-05-20', debug_start: '2026-05-25' },
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01', machine_install_end: '2026-05-10', elec_install_start: '2026-05-15', elec_install_end: '2026-05-20', debug_start: '2026-05-25', debug_end: '2026-06-01', fat_start: '2026-06-02' },
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01', machine_install_end: '2026-05-10', elec_install_start: '2026-05-15', elec_install_end: '2026-05-20', debug_start: '2026-05-25', debug_end: '2026-06-01', fat_start: '2026-06-02', fat_end: '2026-06-05' },
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01', machine_install_end: '2026-05-10', elec_install_start: '2026-05-15', elec_install_end: '2026-05-20', debug_start: '2026-05-25', debug_end: '2026-06-01', fat_start: '2026-06-02', fat_end: '2026-06-05', ship_ready_date: '2026-06-06' },
            { lifecycle_status: 'shipped' }
        ];

        const stages = projects.map(p => calculateStage(p, today));

        const groupCounts = {
            pending_design: stages.filter(s => s === 'pending_design').length,
            design: stages.filter(s => s === 'design').length,
            purchase: stages.filter(s => s === 'purchase').length,
            machine_elec: stages.filter(s => ['machine', 'elec'].includes(s)).length,
            debug_fat: stages.filter(s => ['debug', 'fat'].includes(s)).length,
            packing: stages.filter(s => s === 'packing').length,
            ship_done: stages.filter(s => ['ship', 'done'].includes(s)).length
        };

        const totalInGroups = Object.values(groupCounts).reduce((a, b) => a + b, 0);
        expect(totalInGroups).toBe(projects.length);
    });

    test('no project is counted in more than one mutually-exclusive group', () => {
        const projects = [
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01', machine_install_end: '2026-05-10', elec_install_start: '2026-05-15', elec_install_end: '2026-05-20', debug_start: '2026-05-25', debug_end: '2026-06-01', fat_start: '2026-06-02', fat_end: '2026-06-05' },
            { design_end: '2026-04-01', purchase_end: '2026-04-15', machine_install_start: '2026-05-01', machine_install_end: '2026-05-10', elec_install_start: '2026-05-15', elec_install_end: '2026-05-20', debug_start: '2026-05-25', debug_end: '2026-06-01', fat_start: '2026-06-02', fat_end: '2026-06-05', ship_ready_date: '2026-06-06' },
            { lifecycle_status: 'shipped' }
        ];

        for (const p of projects) {
            const stage = calculateStage(p, today);
            // A project can only belong to one of the 6 non-total groups
            const groupMatches = [
                stage === 'pending_design',
                stage === 'design',
                stage === 'purchase',
                ['machine', 'elec'].includes(stage),
                ['debug', 'fat'].includes(stage),
                stage === 'packing',
                ['ship', 'done'].includes(stage)
            ].filter(Boolean).length;
            expect(groupMatches).toBe(1);
        }
    });
});

describe('overdue ship plan edge cases', () => {
    const today = new Date('2026-06-08T12:00:00+08:00');

    test('overdue ship_plan_date alone does NOT prove shipment — stays in earlier stage', () => {
        expect(calculateStage({
            debug_end: '2026-06-01',
            fat_start: '2026-06-02',
            fat_end: '2026-06-20',
            ship_plan_date: '2026-06-05'   // overdue but no ship_ready_date
        }, today)).toBe('fat');
    });

    test('overdue ship_plan_date with reached ship_ready_date moves to ship', () => {
        expect(calculateStage({
            debug_end: '2026-06-01',
            fat_start: '2026-06-02',
            fat_end: '2026-06-05',
            ship_ready_date: '2026-06-06',
            ship_plan_date: '2026-06-05'
        }, today)).toBe('ship');
    });

    test('overdue ship_plan_date with shipped lifecycle_status moves to done', () => {
        expect(calculateStage({
            lifecycle_status: 'shipped',
            ship_plan_date: '2026-06-05'
        }, today)).toBe('done');
    });
});

describe('fallback /兜底 — projects with partial data', () => {
    const today = new Date('2026-06-08T12:00:00+08:00');

    test('empty project falls back to pending_design', () => {
        expect(calculateStage({}, today)).toBe('pending_design');
    });

    test('project with only po_date falls back to pending_design', () => {
        expect(calculateStage({ po_date: '2026-01-01' }, today)).toBe('pending_design');
    });

    test('project with only ship_plan_date and no other milestones falls back to pending_design', () => {
        expect(calculateStage({ ship_plan_date: '2026-06-05' }, today)).toBe('pending_design');
    });
});
