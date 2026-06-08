/**
 * 导入功能测试脚本
 * 测试新的 upload-real 接口
 */
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const FormData = require('form-data');

const API_URL = 'http://localhost:3004/api';
const TEST_FILE = path.join(__dirname, '..', '每周二：更新各项目内（外）交付计划.xlsx');

async function testImport() {
    console.log('=====================================');
    console.log('导入功能测试');
    console.log('=====================================\n');
    
    // 检查测试文件是否存在
    if (!fs.existsSync(TEST_FILE)) {
        console.error('❌ 测试文件不存在:', TEST_FILE);
        process.exit(1);
    }
    
    console.log('✓ 测试文件存在\n');
    
    try {
        // 步骤 1: 分析文件
        console.log('步骤 1: 分析文件...');
        const formData = new FormData();
        formData.append('file', fs.createReadStream(TEST_FILE));
        
        const analyzeResponse = await axios.post(`${API_URL}/upload-real/analyze-real`, formData, {
            headers: formData.getHeaders(),
            timeout: 60000
        });
        
        if (!analyzeResponse.data.success) {
            throw new Error('文件分析失败: ' + analyzeResponse.data.error);
        }
        
        const { tempId, stats, preview, validation } = analyzeResponse.data;
        
        console.log('✓ 文件分析成功');
        console.log('  - 临时ID:', tempId);
        console.log('  - 项目数:', stats.projectCount);
        console.log('  - 字段映射:', Object.keys(stats.columnMapping).length, '个字段');
        
        if (validation.warnings.length > 0) {
            console.log('  - 警告:', validation.warnings.join(', '));
        }
        
        console.log('\n预览数据 (前3条):');
        preview.slice(0, 3).forEach((proj, i) => {
            console.log(`  ${i + 1}. ${proj.contract_no} - ${proj.process_name} - ${proj.region}`);
        });
        
        // 步骤 2: 确认导入
        console.log('\n步骤 2: 确认导入...');
        const confirmResponse = await axios.post(`${API_URL}/upload-real/confirm-real`, {
            tempId,
            weekNumber: '2026-W14'
        }, {
            timeout: 120000
        });
        
        if (!confirmResponse.data.success) {
            throw new Error('导入失败: ' + confirmResponse.data.error);
        }
        
        console.log('✓ 导入成功');
        console.log('  - 导入项目数:', confirmResponse.data.stats.projectsCount);
        console.log('  - 日志:', confirmResponse.data.log.join(', '));
        
        console.log('\n=====================================');
        console.log('✅ 所有测试通过！');
        console.log('=====================================');
        
    } catch (error) {
        console.error('\n❌ 测试失败:', error.message);
        if (error.response) {
            console.error('响应:', error.response.data);
        }
        process.exit(1);
    }
}

// 检查服务器是否运行
async function checkServer() {
    try {
        await axios.get(`${API_URL}/health`, { timeout: 5000 });
        return true;
    } catch {
        return false;
    }
}

// 主函数
async function main() {
    const isRunning = await checkServer();
    if (!isRunning) {
        console.error('❌ 服务器未运行，请先启动服务器: npm start');
        process.exit(1);
    }
    
    await testImport();
}

main();
