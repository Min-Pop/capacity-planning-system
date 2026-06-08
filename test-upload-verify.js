const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const fetch = require('node-fetch');

async function testAnalyzeStats() {
    const fixturesDir = path.join(__dirname, 'tests/fixtures');
    const files = fs.readdirSync(fixturesDir).filter(f => f.endsWith('.xlsx') && f.includes('每周二'));
    
    const filePath = path.join(fixturesDir, files[0]);
    console.log('Testing analyze stats with:', files[0]);
    
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));
    
    const res = await fetch('http://localhost:3004/api/upload-real/analyze-real', {
        method: 'POST',
        body: form,
        timeout: 30000
    });
    
    const data = await res.json();
    console.log('\n=== Analyze Response ===');
    console.log('Success:', data.success);
    console.log('Base stats:', JSON.stringify(data.data?.baseStats, null, 2));
    console.log('Total projects:', data.data?.totalProjectCount);
    
    // Preview field check
    const preview = data.data?.preview || [];
    console.log('\n=== Field Check (first 3) ===');
    preview.slice(0, 3).forEach((p, i) => {
        console.log(`[${i+1}] region="${p.region}" | base="${p.base}"`);
    });
}

testAnalyzeStats().catch(err => console.error('Test failed:', err.message));
