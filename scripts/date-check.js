const db = require('../src/models/database');
const xlsx = require('xlsx');

// Check database dates vs Excel dates
const wb = xlsx.readFile('../每周二：更新各项目内（外）交付计划0424.xlsx', { cellDates: true });
const sheet = wb.Sheets['对内交付计划汇总'];
const data = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: '' });

// Find date column indices
const headers = data[0];
const designIdx = headers.findIndex(h => String(h).includes('2D出图') || String(h).includes('设计完成'));
const machineStartIdx = headers.findIndex(h => String(h).includes('机装') && String(h).includes('开始'));

console.log('Design column index:', designIdx, 'header:', headers[designIdx]);
console.log('Machine start column index:', machineStartIdx, 'header:', headers[machineStartIdx]);

// Compare first 10 rows
const dbProjects = db.getProjectsByWeek('2026-W17');
console.log('\n=== DB vs Excel date comparison (first 10 rows) ===');
for (let i = 1; i <= 10 && i < data.length; i++) {
    const row = data[i];
    const dbP = dbProjects[i-1];
    const excelDate = row[designIdx];
    const dbDate = dbP ? dbP.design_end : null;
    console.log('Row', i, 'Excel:', excelDate, '| DB:', dbDate, '| Process:', dbP?.process_name);
}

// Check what happens with inferStage at different dates
function inferStage(p, today) {
    const t = today;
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

console.log('\n=== Stage stats at different dates ===');
['2026-04-24', '2026-04-26', '2026-05-01', '2026-06-01', '2026-07-01', '2026-08-01'].forEach(dateStr => {
    const today = new Date(dateStr);
    const stats = { design: 0, purchase: 0, machine: 0, elec: 0, debug: 0, ship: 0 };
    dbProjects.forEach(p => {
        stats[inferStage(p, today)]++;
    });
    console.log('Today=' + dateStr, stats);
});
