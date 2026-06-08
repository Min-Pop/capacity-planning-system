/**
 * 测试运行器
 * 运行所有单元测试
 * @deprecated 请直接使用 jest 运行测试: npm test
 */

const path = require('path');

// 测试模块列表（已更新为当前存在的测试文件）
const testModules = [
    './unit/auth.test.js',
    './unit/database.test.js',
    './unit/excelParser.test.js',
    './unit/statsService.test.js',
    './unit/manpower.test.js'
];

// 运行所有测试
async function runAllTests() {
    console.log('=================================');
    console.log('产能规划系统后端单元测试');
    console.log('=================================');
    console.log();

    let totalPassed = 0;
    let totalFailed = 0;

    for (const modulePath of testModules) {
        try {
            const testModule = require(modulePath);
            if (testModule.runAllTests) {
                const result = testModule.runAllTests();
                totalPassed += result.passed;
                totalFailed += result.failed;
            }
            console.log();
        } catch (error) {
            console.error('加载测试模块失败: ' + modulePath, error.message);
            totalFailed++;
        }
    }

    console.log('=================================');
    console.log('总测试结果');
    console.log('=================================');
    console.log('总计: ' + totalPassed + ' 通过, ' + totalFailed + ' 失败');
    console.log('=================================');

    return { passed: totalPassed, failed: totalFailed };
}

// 运行测试
runAllTests().then(result => {
    process.exit(result.failed > 0 ? 1 : 0);
}).catch(error => {
    console.error('测试运行失败:', error);
    process.exit(1);
});
