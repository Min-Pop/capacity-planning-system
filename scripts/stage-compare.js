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

const dateStats = { design: 0, purchase: 0, machine: 0, elec: 0, debug: 0, ship: 0 };
const excelStats = {};
let mismatch = 0;
const mismatchExamples = [];

projects.forEach(p => {
    const inferred = inferStage(p);
    dateStats[inferred]++;

    const excelStage = p.current_stage || '空';
    excelStats[excelStage] = (excelStats[excelStage] || 0) + 1;

    const inferredNorm = inferred === 'machine' ? '机装' :
                         inferred === 'elec' ? '电装' :
                         inferred === 'debug' ? '调试' :
                         inferred === 'ship' ? '出货' :
                         inferred === 'purchase' ? '采购' :
                         inferred === 'design' ? '设计' : inferred;

    const excelNorm = String(excelStage).replace(/\s/g, '');
    if (!excelNorm.includes(inferredNorm) && inferredNorm !== '空' && excelNorm !== '空') {
        mismatch++;
        if (mismatchExamples.length < 10) {
            mismatchExamples.push({
                process: p.process_name,
                excelStage: p.current_stage,
                inferred: inferredNorm,
                designEnd: p.design_end,
                purchaseEnd: p.purchase_end,
                machineStart: p.machine_install_start,
                machineEnd: p.machine_install_end
            });
        }
    }
});

console.log('=== 日期推断统计 ===');
console.log('design (设计中):', dateStats.design);
console.log('purchase (采购中):', dateStats.purchase);
console.log('machine (机装中):', dateStats.machine);
console.log('elec (电装中):', dateStats.elec);
console.log('debug (调试中):', dateStats.debug);
console.log('ship (出货中):', dateStats.ship);
console.log('Total:', projects.length);

console.log('\n=== Excel 当前阶段统计 ===');
Object.entries(excelStats).sort((a,b) => b[1] - a[1]).forEach(([stage, count]) => {
    console.log(stage + ':', count);
});

console.log('\n=== 不一致项目数 ===');
console.log('mismatch:', mismatch);

console.log('\n=== 前10个不一致示例 ===');
mismatchExamples.forEach(e => console.log(e));
