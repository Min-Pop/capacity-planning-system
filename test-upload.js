const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const fetch = require('node-fetch');

async function testUpload() {
    const fixturesDir = path.join(__dirname, 'tests/fixtures');
    const files = fs.readdirSync(fixturesDir).filter(f => f.endsWith('.xlsx') && f.includes('每周二'));
    
    if (files.length === 0) {
        console.log('No test Excel files found');
        return;
    }
    
    const filePath = path.join(fixturesDir, files[0]);
    console.log('Testing upload with:', filePath);
    console.log('File size:', (fs.statSync(filePath).size / 1024).toFixed(1), 'KB');
    
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));
    
    try {
        const start = Date.now();
        const res = await fetch('http://localhost:3004/api/upload-real/analyze-real', {
            method: 'POST',
            body: form,
            timeout: 60000
        });
        const elapsed = Date.now() - start;
        console.log(`\nAnalyze API responded in ${elapsed}ms`);
        console.log('HTTP Status:', res.status);
        
        const data = await res.json();
        console.log('Response success:', data.success);
        console.log('Sheet count:', data.data?.sheetCount);
        console.log('Total projects:', data.data?.totalProjectCount);
        console.log('Base stats:', JSON.stringify(data.data?.baseStats, null, 2));
        
        // Save result
        fs.writeFileSync('analyze-result.json', JSON.stringify(data, null, 2));
        console.log('\nResult saved to analyze-result.json');
        
        // Preview first 5 projects
        const preview = data.data?.preview || [];
        console.log('\n=== Preview projects (first 5) ===');
        preview.slice(0, 5).forEach((p, i) => {
            console.log(`\n[${i+1}]`);
            console.log('  contract_no:', p.contract_no);
            console.log('  region (区域/拉线):', p.region);
            console.log('  base (装配基地):', p.base);
            console.log('  process_name:', p.process_name);
            console.log('  customer:', p.customer);
        });
        
    } catch (err) {
        console.error('Upload failed:', err.message);
    }
}

testUpload();
