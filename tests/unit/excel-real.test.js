/**
 * excel-real 单元测试
 * 测试实际交付计划文件解析逻辑
 */

const path = require('path');
const fs = require('fs');
const xlsx = require('xlsx');
const {
    excelDateToJSDate,
    parseHeaderMapping,
    parseDeliverySheet,
    analyzeWorkbook,
    validateAnalysis,
    FIELD_MAPPING
} = require('../../src/utils/excel-real');

describe('excel-real 工具函数', () => {
    describe('excelDateToJSDate', () => {
        test('应正确转换 Date 对象', () => {
            const date = new Date('2025-03-15');
            expect(excelDateToJSDate(date)).toBe('2025-03-15');
        });

        test('应正确转换字符串日期', () => {
            expect(excelDateToJSDate('2025-03-15')).toBe('2025-03-15');
        });

        test('应正确转换 Excel 数字日期', () => {
            // Excel 日期 45000 对应大约 2023-03-02
            const result = excelDateToJSDate(45000);
            expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        });

        test('无效输入应返回 null', () => {
            expect(excelDateToJSDate(null)).toBeNull();
            expect(excelDateToJSDate('')).toBeNull();
            expect(excelDateToJSDate(undefined)).toBeNull();
            expect(excelDateToJSDate('invalid')).toBeNull();
        });
    });

    describe('parseHeaderMapping', () => {
        test('应精确匹配标准字段', () => {
            const headers = ['序号', '客户', '合同名称', '工序名称'];
            const mapping = parseHeaderMapping(headers);
            expect(mapping[0]).toBe('seq_no');
            expect(mapping[1]).toBe('customer');
            expect(mapping[2]).toBe('contract_no');
            expect(mapping[3]).toBe('process_name');
        });

        test('应处理带换行符的表头', () => {
            const headers = ['机装\n开始时间', '电装\n完成时间', '调试\n完成时间'];
            const mapping = parseHeaderMapping(headers);
            expect(mapping[0]).toBe('machine_install_start');
            expect(mapping[1]).toBe('elec_install_end');
            expect(mapping[2]).toBe('debug_end');
        });

        test('应处理去除换行符后的表头', () => {
            const headers = ['机装开始时间', '电装完成时间'];
            const mapping = parseHeaderMapping(headers);
            expect(mapping[0]).toBe('machine_install_start');
            expect(mapping[1]).toBe('elec_install_end');
        });

        test('不认识的表头应被忽略', () => {
            const headers = ['未知字段', '自定义列'];
            const mapping = parseHeaderMapping(headers);
            expect(Object.keys(mapping).length).toBe(0);
        });

        test('应区分客户、区域和拉线辅助列', () => {
            expect(parseHeaderMapping(['客户', '区域/拉线', '客户+区域'])).toEqual({
                0: 'customer',
                1: 'line',
                2: 'region'
            });
        });
    });

    describe('parseDeliverySheet', () => {
        test('应解析出项目数据', () => {
            const sheetData = [
                ['序号', '合同名称', '工序名称', '数量', '机装\n开始时间'],
                [1, 'DX2501-001', '顶盖焊接机', 1, '2025-03-01'],
                [2, 'DX2501-002', '密封钉焊接机', 2, '2025-03-05'],
                ['', '', '', '', ''] // 空行应被跳过
            ];

            const workbook = xlsx.utils.book_new();
            const worksheet = xlsx.utils.aoa_to_sheet(sheetData);
            xlsx.utils.book_append_sheet(workbook, worksheet, 'test');

            const sheet = workbook.Sheets.test;
            const result = parseDeliverySheet(sheet);

            expect(result.projects.length).toBe(2);
            expect(result.projects[0].contract_no).toBe('DX2501-001');
            expect(result.projects[0].process_name).toBe('顶盖焊接机');
            expect(result.projects[0].quantity).toBe(1);
            expect(result.projects[0].machine_install_start).toBe('2025-03-01');
        });

        test('无数据时应返回空数组', () => {
            const sheetData = [['序号', '合同名称']];
            const workbook = xlsx.utils.book_new();
            const worksheet = xlsx.utils.aoa_to_sheet(sheetData);
            xlsx.utils.book_append_sheet(workbook, worksheet, 'test');

            const result = parseDeliverySheet(workbook.Sheets.test);
            expect(result.projects.length).toBe(0);
            expect(result.totalRows).toBe(0);
        });
    });

    describe('analyzeWorkbook', () => {
        const testFilePath = path.join(__dirname, 'test-delivery.xlsx');

        beforeAll(() => {
            // 创建测试用 Excel 文件
            const data = [
                ['序号', '合同名称', '工序名称', '数量', '机装\n开始时间'],
                [1, 'DX2501-001', '顶盖焊接机', 1, '2025-03-01'],
                [2, 'DX2501-002', '密封钉焊接机', 2, '2025-03-05']
            ];
            const workbook = xlsx.utils.book_new();
            const ws1 = xlsx.utils.aoa_to_sheet(data);
            xlsx.utils.book_append_sheet(workbook, ws1, '对内交付计划汇总');

            const data2 = [
                ['序号', '合同名称', '工序名称', '数量'],
                [1, 'EXT-001', '外包装机', 1]
            ];
            const ws2 = xlsx.utils.aoa_to_sheet(data2);
            xlsx.utils.book_append_sheet(workbook, ws2, '对（外）交付计划汇总');

            xlsx.writeFile(workbook, testFilePath);
        });

        afterAll(() => {
            if (fs.existsSync(testFilePath)) {
                fs.unlinkSync(testFilePath);
            }
        });

        test('应识别对内和对外工作表', () => {
            const result = analyzeWorkbook(testFilePath);
            expect(result.detectedSheets.internal).toBe('对内交付计划汇总');
            expect(result.detectedSheets.external).toBe('对（外）交付计划汇总');
            expect(result.parseResults.internal.projects.length).toBe(2);
            expect(result.parseResults.external.projects.length).toBe(1);
        });
    });

    describe('validateAnalysis', () => {
        test('无数据时应返回 invalid', () => {
            const analysis = {
                parseResults: { internal: { projects: [] } }
            };
            const result = validateAnalysis(analysis);
            expect(result.valid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
        });

        test('有数据时应返回 valid 并包含统计 warnings', () => {
            const analysis = {
                parseResults: {
                    internal: {
                        projects: [
                            { contract_no: 'C001', process_name: '顶盖焊接机' }
                        ]
                    }
                }
            };
            const result = validateAnalysis(analysis);
            expect(result.valid).toBe(true);
            expect(result.errors.length).toBe(0);
            expect(result.warnings.some(w => w.includes('对内交付计划'))).toBe(true);
        });

        test('缺少关键字段时应发出警告', () => {
            const analysis = {
                parseResults: {
                    internal: {
                        projects: [{ contract_no: '', process_name: '' }]
                    }
                }
            };
            const result = validateAnalysis(analysis);
            expect(result.valid).toBe(true);
            expect(result.warnings.some(w => w.includes('合同名称'))).toBe(true);
            expect(result.warnings.some(w => w.includes('工序名称'))).toBe(true);
        });
    });
});
