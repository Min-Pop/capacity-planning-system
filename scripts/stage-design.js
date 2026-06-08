const db = require('../src/models/database');
const projects = db.getProjectsByWeek('2026-W17');

function inferStage(p, today) {
    const t = today || new Date('2026-04-24');
    const shipDate = p.ship_plan_date ? new Date(p.ship_plan_date) : null;
    const debugEnd = p.debug_end ? new Date(p.debug_end) : null;
    const debugStart = p.debug_start ? new Date(p.debug_start) : null;
    const elecEnd = p.elec_install_end ? new Date(p.elec_install_end) : null;
    const elecStart = p.elec_install_start ? new Date(p.elec_install_start) : null;
    const machineEnd = p.machine_install_end ? new Date(p.machine_install_end) : null;
    const machineStart = p.machine_install_start ? new Date(p.machine_install_start) : null;
    const purchaseEnd = p.purchase_end ? new Date(p.purchase_end) : null;
    const designEnd = p.design_end ? new Date(p.design_end) : null;
    if (shipDate && t >= shipDate) return 'ship';
    if (debugEnd && t >= debugEnd) return 'ship';
    if (debugStart && t >= debugStart) return 'debug';
    if (elecEnd && t >= elecEnd) return 'debug';
    if (elecStart && t >= elecStart) return 'elec';
    if (machineEnd && t >= machineEnd) return 'elec';
    if (machineStart && t >= machineStart) return 'machine';
    if (purchaseEnd && t >= purchaseEnd) return 'purchase';
    if (designEnd && t >= designEnd) return 'purchase';
    return 'design';
}

const today = new Date('2026-04-24');
const designProjects = projects.filter(p => inferStage(p, today) === 'design');

console.log('Today:', today.toISOString().split('T')[0]);
console.log('Design projects count:', designProjects.length);

// Analyze why they are in design stage
let noDesignEnd = 0;
let designEndFuture = 0;
let designEndPastButNoPurchaseEnd = 0;
let designEndPastPurchaseEndPastButNoMachineStart = 0;

const samples = [];

designProjects.forEach((p, idx) => {
    const de = p.design_end ? new Date(p.design_end) : null;
    const pe = p.purchase_end ? new Date(p.purchase_end) : null;
    const ms = p.machine_install_start ? new Date(p.machine_install_start) : null;

    if (!de) noDesignEnd++;
    else if (de > today) designEndFuture++;
    else if (!pe) designEndPastButNoPurchaseEnd++;
    else if (pe <= today && (!ms || ms > today)) designEndPastPurchaseEndPastButNoMachineStart++;

    if (idx < 20) {
        samples.push({
            process: p.process_name,
            design_end: p.design_end,
            purchase_end: p.purchase_end,
            machine_start: p.machine_install_start,
            machine_end: p.machine_install_end
        });
    }
});

console.log('\n=== 为什么被判定为设计中 ===');
console.log('design_end 为空:', noDesignEnd);
console.log('design_end 在未来:', designEndFuture);
console.log('design_end 已过但 purchase_end 为空:', designEndPastButNoPurchaseEnd);
console.log('design_end 和 purchase_end 都已过但 machine_start 为空或在将来:', designEndPastPurchaseEndPastButNoMachineStart);

console.log('\n=== 前20个示例 ===');
samples.forEach(s => console.log(s));

// Check projects that have machine_start in the past but still in design
const shouldBeMachine = designProjects.filter(p => {
    const ms = p.machine_install_start ? new Date(p.machine_install_start) : null;
    return ms && ms <= today;
});
console.log('\n=== machine_start 已过但仍被判定为设计中的项目 ===');
console.log('Count:', shouldBeMachine.length);
shouldBeMachine.slice(0, 10).forEach(p => {
    console.log({
        process: p.process_name,
        machine_start: p.machine_install_start,
        machine_end: p.machine_install_end,
        elec_start: p.elec_install_start,
        elec_end: p.elec_install_end,
        debug_start: p.debug_start,
        debug_end: p.debug_end,
        ship_plan: p.ship_plan_date
    });
});
