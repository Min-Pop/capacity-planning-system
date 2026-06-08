/**
 * Excel 文件诊断脚本
 * 详细分析 "每周二：更新各项目内（外）交付计划.xlsx" 文件结构
 */
const xlsx = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, '..', '每周二：更新各项目内（外）交付计划.xlsx');

console.log('========================================');
console.log('Excel 文件诊断');
console.log('========================================');
console.log('文件路径:', filePath);
console.log('');

try {
    // 读取工作簿
    const workbook = xlsx.readFile(filePath, { cellDates: true });
    
    console.log('工作表列表:', workbook.SheetNames);
    console.log('');
    
    // 分析每个工作表
    workbook.SheetNames.forEach((sheetName, index) => {
        console.log(`\n========================================`);
        console.log(`工作表 ${index + 1}: ${sheetName}`);
        console.log('========================================');
        
        const sheet = workbook.Sheets[sheetName];
        
        // 获取范围信息
        const range = xlsx.utils.decode_range(sheet['!ref'] || 'A1');
        console.log('数据范围:', sheet['!ref']);
        console.log('起始行:', range.s.r, '(0-indexed)');
        console.log('结束行:', range.e.r, '(0-indexed)');
        console.log('总行数:', range.e.r - range.s.r + 1);
        console.log('');
        
        // 转换为二维数组（原始格式）
        const rawData = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: '' });
        
        console.log('原始数据结构（前5行）:');
        rawData.slice(0, 5).forEach((row, idx) => {
            console.log(`  行 ${idx}:`, row.slice(0, 10).map(v => String(v).substring(0, 20)));
        });
        
        // 分析表头（第一行）
        if (rawData.length > 0) {
            console.log('\n完整表头（第一行）:');
            const headers = rawData[0];
            headers.forEach((h, idx) => {
                const display = String(h).replace(/\n/g, '\\n').substring(0, 30);
                console.log(`  列 ${idx}: "${display}"`);
            });
            
            // 查找关键字段位置
            console.log('\n关键字段位置:');
            const keywords = ['序号', '合同名称', '工序名称', '区域', '机装', '电装', '调试', '发货'];
            keywords.forEach(kw => {
                const positions = [];
                headers.forEach((h, idx) => {
                    if (String(h).includes(kw)) {
                        positions.push(idx);
                    }
                });
                if (positions.length > 0) {
                    console.log(`  "${kw}": 列 ${positions.join(', ')}`);
                }
            });
        }
        
        // 检查数据行
        console.log('\n数据行分析:');
        let dataRowCount = 0;
        let emptyRowCount = 0;
        let validRowCount = 0;
        
        for (let i = 1; i < rawData.length && i < 50; i++) {  // 检查前50行数据
            const row = rawData[i];
            dataRowCount++;
            
            // 检查是否为空行
            const hasData = row.some(cell => cell !== '' && cell !== null && cell !== undefined);
            if (!hasData) {
                emptyRowCount++;
                continue;
            }
            
            // 检查关键字段
            const seqNo = row[0];
            const contractName = row[6];  // 假设合同名称在第7列
            
            if (seqNo || contractName) {
                validRowCount++;
                if (validRowCount <= 3) {
                    console.log(`\n  有效行 ${i} (序号=${seqNo}):`);
                    console.log(`    原始数据:`, row.slice(0, 15).map(v => {
                        if (v instanceof Date) return `Date:${v.toISOString().split('T')[0]}`;
                        return String(v).substring(0, 20);
                    }));
                }
            }
        }
        
        console.log(`\n数据行统计:`);
        console.log(`  检查行数: ${dataRowCount}`);
        console.log(`  空行数: ${emptyRowCount}`);
        console.log(`  有效行数: ${validRowCount}`);
    });
    
} catch (error) {
    console.error('诊断失败:', error.message);
    console.error(error.stack);
}
