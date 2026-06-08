const db = require('../src/models/database');
const projects = db.getProjectsByWeek('2026-W17');
console.log('W17 total:', projects.length);

let emptyContract = 0;
let noDx = 0;
const keys = new Set();
let dupKeys = 0;
projects.forEach(p => {
    if (!p.contract_no) emptyContract++;
    else if (!String(p.contract_no).includes('DX')) noDx++;

    const hasContract = p.contract_no && String(p.contract_no).includes('DX');
    const key = hasContract
        ? `${p.customer || ''}|${p.region || ''}|${p.process_name || ''}|${p.batch || ''}|${p.contract_no || ''}`
        : `${p.customer || ''}|${p.region || ''}|${p.process_name || ''}|${p.batch || ''}`;
    if (keys.has(key)) dupKeys++;
    keys.add(key);
});
console.log('Empty contract_no:', emptyContract);
console.log('Has contract_no but no DX:', noDx);
console.log('Duplicate keys:', dupKeys);

const all = db.getAllProjects();
const weekCounts = {};
all.forEach(p => {
    weekCounts[p.week_number] = (weekCounts[p.week_number] || 0) + 1;
});
console.log('All week counts:', weekCounts);
