const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const fetch = require('node-fetch');

async function testFullImport() {
    const fixturesDir = path.join(__dirname, 'tests/fixtures');
    const files = fs.readdirSync(fixturesDir).filter(f => f.endsWith('.xlsx') && f.includes('每周二'));
    
    if (files.length === 0) {
        console.log('No test Excel files found');
        return;
    }
    
    const filePath = path.join(fixturesDir, files[0]);
    console.log('=== Step 1: Analyze ===');
    console.log('File:', filePath, '(', (fs.statSync(filePath).size / 1024).toFixed(1), 'KB)');
    
    // Step 1: Analyze
    const form1 = new FormData();
    form1.append('file', fs.createReadStream(filePath));
    
    const analyzeStart = Date.now();
    const analyzeRes = await fetch('http://localhost:3004/api/upload-real/analyze-real', {
        method: 'POST',
        body: form1,
        timeout: 120000
    });
    const analyzeElapsed = Date.now() - analyzeStart;
    console.log(`Analyze completed in ${analyzeElapsed}ms`);
    
    const analyzeData = await analyzeRes.json();
    if (!analyzeData.success) {
        console.error('Analyze failed:', analyzeData);
        return;
    }
    
    const tempId = analyzeData.data?.tempId;
    const preview = analyzeData.data?.preview || [];
    console.log('TempId:', tempId);
    console.log('Preview count:', preview.length);
    
    // Check field mapping
    console.log('\n=== Field Mapping Check ===');
    const sample = preview.slice(0, 3);
    sample.forEach((p, i) => {
        console.log(`[${i+1}] region="${p.region}" base="${p.base}" contract_no="${p.contract_no}"`);
    });
    
    // Step 2: Confirm import
    console.log('\n=== Step 2: Confirm Import ===');
    const confirmBody = {
        tempId: tempId,
        weekNumber: '2026-W13',
        selectedSheets: ['internal', 'external'],
        importMode: 'replace'
    };
    
    const confirmStart = Date.now();
    const confirmRes = await fetch('http://localhost:3004/api/upload-real/confirm-real', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(confirmBody),
        timeout: 120000
    });
    const confirmElapsed = Date.now() - confirmStart;
    console.log(`Confirm completed in ${confirmElapsed}ms`);
    
    const confirmData = await confirmRes.json();
    console.log('Confirm status:', confirmRes.status);
    console.log('Confirm success:', confirmData.success);
    console.log('Result:', JSON.stringify(confirmData.data, null, 2));
    
    // Step 3: Verify database
    console.log('\n=== Step 3: Verify Database ===');
    const db = require('./src/models/database');
    const allProjects = db.getAllProjects();
    console.log('Total projects in DB:', allProjects.length);
    
    // Check base distribution
    const baseStats = {};
    const regionStats = {};
    allProjects.forEach(p => {
        const b = p.base || '未指定';
        const r = p.region || '未指定';
        baseStats[b] = (baseStats[b] || 0) + 1;
        regionStats[r] = (regionStats[r] || 0) + 1;
    });
    
    console.log('\nBase (装配基地) distribution:');
    Object.entries(baseStats).forEach(([k, v]) => console.log(`  ${k}: ${v}`));
    
    console.log('\nRegion (区域/拉线) distribution (top 10):');
    Object.entries(regionStats)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .forEach(([k, v]) => console.log(`  ${k}: ${v}`));
    
    // Check for mixed values
    const bases = Object.keys(baseStats);
    const hasMixedRegionInBase = bases.some(b => b.includes('惠州') || b.includes('溧阳'));
    console.log('\nField integrity check:');
    console.log('  base field contains valid bases:', bases.every(b => ['惠州8仓', '惠州11仓', '惠州12仓', '溧阳', '外包'].some(vb => b.includes(vb) || b === vb)));
    console.log('  region field is separate from base:', !hasMixedRegionInBase);
}

testFullImport().catch(err => {
    console.error('Test failed:', err.message);
    process.exit(1);
});
