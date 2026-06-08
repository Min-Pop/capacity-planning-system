#!/usr/bin/env node
/**
 * React前端问题诊断脚本
 * 详细检查JS加载、API连接、渲染错误
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const results = [];

function log(message, status = 'INFO') {
    const icons = { PASS: '✅', FAIL: '❌', INFO: 'ℹ️', WARN: '⚠️' };
    console.log(`${icons[status] || 'ℹ️'} ${message}`);
    results.push({ message, status });
}

function checkFile(filePath) {
    try {
        const stats = fs.statSync(filePath);
        return { exists: true, size: stats.size };
    } catch (e) {
        return { exists: false, error: e.message };
    }
}

async function httpRequest(url, options = {}) {
    return new Promise((resolve, reject) => {
        const req = http.get(url, options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, data }));
        });
        req.on('error', reject);
        req.setTimeout(options.timeout || 5000, () => {
            req.destroy();
            reject(new Error('Request timeout'));
        });
    });
}

async function diagnose() {
    log('='.repeat(70));
    log('React前端问题诊断');
    log('='.repeat(70));

    // 1. 检查构建文件
    log('\n--- 1. 检查构建文件 ---');
    const distDir = path.join(__dirname, 'public', 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    
    const indexCheck = checkFile(indexHtml);
    if (indexCheck.exists) {
        log(`index.html 存在 (${indexCheck.size} bytes)`, 'PASS');
        
        // 读取并分析index.html
        const html = fs.readFileSync(indexHtml, 'utf8');
        const scriptMatch = html.match(/src="([^"]+\.js)"/g);
        if (scriptMatch) {
            log(`找到 ${scriptMatch.length} 个JS引用`, 'INFO');
            scriptMatch.forEach(src => {
                const jsPath = src.replace('src="', '').replace('"', '');
                const fullPath = path.join(distDir, jsPath.replace(/^\//, ''));
                const jsCheck = checkFile(fullPath);
                log(`  ${jsPath}: ${jsCheck.exists ? '✓' : '✗'}`, jsCheck.exists ? 'PASS' : 'FAIL');
            });
        }
    } else {
        log('index.html 不存在!', 'FAIL');
    }

    // 2. 测试HTTP访问
    log('\n--- 2. 测试HTTP访问 ---');
    
    try {
        const indexRes = await httpRequest('http://localhost:3004/');
        log(`首页状态: ${indexRes.status}`, indexRes.status === 200 ? 'PASS' : 'FAIL');
        
        if (indexRes.status === 200) {
            const hasRoot = indexRes.data.includes('id="root"');
            log(`包含root元素: ${hasRoot}`, hasRoot ? 'PASS' : 'WARN');
            
            // 检查JS引用
            const jsMatches = indexRes.data.match(/src="\/assets\/[^"]+\.js"/g) || [];
            log(`页面引用 ${jsMatches.length} 个JS文件`, jsMatches.length > 0 ? 'PASS' : 'WARN');
        }
    } catch (e) {
        log(`首页访问失败: ${e.message}`, 'FAIL');
    }

    // 3. 测试JS文件访问
    log('\n--- 3. 测试JS文件访问 ---');
    const jsFiles = [
        '/assets/index-AgmfLCep.js',
        '/assets/vendor-CveE2Y_e.js',
        '/assets/state-D7xSGGyW.js'
    ];
    
    for (const jsFile of jsFiles) {
        try {
            const res = await httpRequest(`http://localhost:3004${jsFile}`);
            const status = res.status === 200 ? 'PASS' : 'FAIL';
            const size = res.data.length > 1000 ? `${Math.round(res.data.length/1024)}KB` : `${res.data.length}B`;
            log(`${jsFile}: ${res.status} (${size})`, status);
            
            // 检查JS内容
            if (res.status === 200 && res.data.length < 100) {
                log(`  内容: ${res.data.substring(0, 50)}`, 'WARN');
            }
        } catch (e) {
            log(`${jsFile}: 错误 - ${e.message}`, 'FAIL');
        }
    }

    // 4. 测试API连接
    log('\n--- 4. 测试API连接 ---');
    
    try {
        const healthRes = await httpRequest('http://localhost:3004/health');
        log(`健康检查: ${healthRes.status}`, healthRes.status === 200 ? 'PASS' : 'FAIL');
    } catch (e) {
        log(`健康检查失败: ${e.message}`, 'FAIL');
    }
    
    try {
        const apiRes = await httpRequest('http://localhost:3004/api/test');
        log(`API测试: ${apiRes.status}`, apiRes.status === 200 ? 'PASS' : 'FAIL');
    } catch (e) {
        log(`API测试失败: ${e.message}`, 'FAIL');
    }

    // 5. 检查CSS文件
    log('\n--- 5. 检查CSS文件 ---');
    try {
        const cssRes = await httpRequest('http://localhost:3004/assets/index-CYBe6zwH.css');
        log(`CSS文件: ${cssRes.status} (${Math.round(cssRes.data.length/1024)}KB)`, 
            cssRes.status === 200 ? 'PASS' : 'FAIL');
    } catch (e) {
        log(`CSS文件访问失败: ${e.message}`, 'FAIL');
    }

    // 6. 检查CORS配置
    log('\n--- 6. 检查响应头 ---');
    try {
        const res = await httpRequest('http://localhost:3004/');
        const contentType = res.headers['content-type'];
        log(`Content-Type: ${contentType}`, contentType ? 'INFO' : 'WARN');
    } catch (e) {
        log('无法获取响应头', 'FAIL');
    }

    // 输出报告
    printReport();
}

function printReport() {
    log('\n' + '='.repeat(70));
    log('诊断报告');
    log('='.repeat(70));
    
    const passed = results.filter(r => r.status === 'PASS').length;
    const failed = results.filter(r => r.status === 'FAIL').length;
    const warnings = results.filter(r => r.status === 'WARN').length;
    
    log(`通过: ${passed}`, 'PASS');
    log(`警告: ${warnings}`, warnings > 0 ? 'WARN' : 'INFO');
    log(`失败: ${failed}`, failed > 0 ? 'FAIL' : 'INFO');
    log(`总计: ${results.length} 项`, 'INFO');
    
    if (failed > 0) {
        log('\n需要修复的问题:', 'FAIL');
        results.filter(r => r.status === 'FAIL').forEach(r => {
            log(`  - ${r.message}`, 'FAIL');
        });
    }
}

diagnose().catch(e => {
    log(`诊断失败: ${e.message}`, 'FAIL');
    console.error(e);
});
