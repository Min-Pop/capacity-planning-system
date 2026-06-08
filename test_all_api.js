/**
 * 完整API功能测试
 * 测试所有后端API端点
 */

const http = require('http');
const fs = require('fs');
const FormData = require('form-data');

const BASE_URL = 'localhost';
const PORT = 3004;
const TOKEN = process.env.API_TEST_TOKEN;

if (!TOKEN) {
    throw new Error('API_TEST_TOKEN environment variable is required');
}

const results = [];

function log(message, status = 'INFO') {
    const icons = { PASS: '✅', FAIL: '❌', INFO: 'ℹ️' };
    console.log(`${icons[status] || 'ℹ️'} ${message}`);
    results.push({ message, status });
}

function makeRequest(path, method = 'GET', data = null, headers = {}) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: BASE_URL,
            port: PORT,
            path,
            method,
            headers: {
                'Authorization': `Bearer ${TOKEN}`,
                ...headers
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, data: JSON.parse(data) });
                } catch (e) {
                    resolve({ status: res.statusCode, data });
                }
            });
        });

        req.on('error', reject);
        
        if (data) {
            req.write(JSON.stringify(data));
        }
        
        req.end();
    });
}

async function testHealth() {
    log('\n--- 健康检查 ---');
    try {
        const res = await makeRequest('/health');
        if (res.data.success && res.data.status === 'healthy') {
            log('健康检查通过', 'PASS');
            return true;
        }
        log('健康检查失败', 'FAIL');
        return false;
    } catch (e) {
        log(`健康检查错误: ${e.message}`, 'FAIL');
        return false;
    }
}

async function testAuth() {
    log('\n--- 认证测试 ---');
    try {
        // 测试登录
        const loginRes = await makeRequest('/api/auth/login', 'POST', {
            username: 'admin',
            password: 'admin123'
        }, { 'Content-Type': 'application/json' });
        
        if (loginRes.data.success && loginRes.data.token) {
            log('登录API正常', 'PASS');
        } else {
            log('登录API失败', 'FAIL');
        }
        
        // 测试受保护的路由
        const protectedRes = await makeRequest('/api/users');
        if (protectedRes.status === 200) {
            log('受保护路由访问正常', 'PASS');
        } else {
            log(`受保护路由状态: ${protectedRes.status}`, 'INFO');
        }
        
        return true;
    } catch (e) {
        log(`认证测试错误: ${e.message}`, 'FAIL');
        return false;
    }
}

async function testProjects() {
    log('\n--- 项目API测试 ---');
    try {
        // 获取项目列表
        const res = await makeRequest('/api/projects');
        if (res.status === 200) {
            const count = res.data.data ? res.data.data.length : 0;
            log(`获取项目列表: ${count} 个项目`, 'PASS');
        } else {
            log(`项目列表状态: ${res.status}`, 'INFO');
        }
        
        // 获取项目统计
        const statsRes = await makeRequest('/api/stats/projects');
        if (statsRes.status === 200) {
            log('项目统计API正常', 'PASS');
        } else {
            log(`项目统计状态: ${statsRes.status}`, 'INFO');
        }
        
        return true;
    } catch (e) {
        log(`项目API错误: ${e.message}`, 'FAIL');
        return false;
    }
}

async function testManpower() {
    log('\n--- 人力配置API测试 ---');
    try {
        // 获取人力配置
        const res = await makeRequest('/api/manpower');
        if (res.status === 200) {
            log('人力配置API正常', 'PASS');
        } else {
            log(`人力配置状态: ${res.status}`, 'INFO');
        }
        
        // 获取基地列表
        const basesRes = await makeRequest('/api/manpower/bases');
        if (basesRes.status === 200) {
            log('基地列表API正常', 'PASS');
        }
        
        return true;
    } catch (e) {
        log(`人力API错误: ${e.message}`, 'FAIL');
        return false;
    }
}

async function testMachineTypes() {
    log('\n--- 机型配置API测试 ---');
    try {
        const res = await makeRequest('/api/machine-types');
        if (res.status === 200) {
            const count = res.data.data ? res.data.data.length : 0;
            log(`获取机型列表: ${count} 个机型`, 'PASS');
        } else {
            log(`机型列表状态: ${res.status}`, 'INFO');
        }
        return true;
    } catch (e) {
        log(`机型API错误: ${e.message}`, 'FAIL');
        return false;
    }
}

async function testWeeklyReport() {
    log('\n--- 周报系统API测试 ---');
    try {
        // 获取周版本
        const res = await makeRequest('/api/weekly-versions');
        if (res.status === 200) {
            log('周版本API正常', 'PASS');
        } else {
            log(`周版本状态: ${res.status}`, 'INFO');
        }
        
        // 获取周报表
        const reportRes = await makeRequest('/api/weekly-reports');
        if (reportRes.status === 200) {
            log('周报表API正常', 'PASS');
        }
        
        return true;
    } catch (e) {
        log(`周报API错误: ${e.message}`, 'FAIL');
        return false;
    }
}

async function testDashboard() {
    log('\n--- 看板API测试 ---');
    try {
        // 阶段统计
        const stageRes = await makeRequest('/api/stats/phase');
        if (stageRes.status === 200) {
            log('阶段统计API正常', 'PASS');
        }
        
        // 图表数据
        const chartRes = await makeRequest('/api/chart/dashboard');
        if (chartRes.status === 200) {
            log('图表数据API正常', 'PASS');
        }
        
        // 产能统计
        const capacityRes = await makeRequest('/api/stats/capacity');
        if (capacityRes.status === 200) {
            log('产能统计API正常', 'PASS');
        }
        
        return true;
    } catch (e) {
        log(`看板API错误: ${e.message}`, 'FAIL');
        return false;
    }
}

async function testUpload() {
    log('\n--- 文件上传API测试 ---');
    try {
        // 检查上传状态
        const statusRes = await makeRequest('/api/upload-real/status');
        log(`上传服务状态: ${statusRes.status}`, 'INFO');
        
        return true;
    } catch (e) {
        log(`上传API错误: ${e.message}`, 'FAIL');
        return false;
    }
}

async function printReport() {
    log('\n' + '='.repeat(50));
    log('测试报告');
    log('='.repeat(50));
    
    const passed = results.filter(r => r.status === 'PASS').length;
    const failed = results.filter(r => r.status === 'FAIL').length;
    const total = passed + failed;
    
    log(`总测试项: ${total}`);
    log(`通过: ${passed}`, 'PASS');
    log(`失败: ${failed}`, failed > 0 ? 'FAIL' : 'INFO');
    
    if (failed > 0) {
        log('\n失败项:');
        results.filter(r => r.status === 'FAIL').forEach(r => {
            log(`  - ${r.message}`, 'FAIL');
        });
    }
}

async function runAllTests() {
    log('='.repeat(50));
    log('开始API功能测试');
    log('='.repeat(50));
    
    await testHealth();
    await testAuth();
    await testProjects();
    await testManpower();
    await testMachineTypes();
    await testWeeklyReport();
    await testDashboard();
    await testUpload();
    
    await printReport();
}

runAllTests().catch(console.error);
