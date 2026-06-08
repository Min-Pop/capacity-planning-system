/**
 * 人力服务单元测试
 * 测试人力配置和负荷分析功能
 */

jest.mock('../../src/models/database', () => ({
    getManpowerConfig: jest.fn(),
    getAllManpowerConfig: jest.fn(),
    upsertManpowerConfig: jest.fn(),
    getAllProjects: jest.fn(),
    getAllMachineTypes: jest.fn(),
}));

const db = require('../../src/models/database');
const manpowerService = require('../../src/services/manpower');

describe('Manpower Service', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getManpowerConfig', () => {
        test('应返回现有人力配置', () => {
            const mockConfig = {
                base: '溧阳',
                month: '2024-03',
                personnel: { machine_installer: 10 },
                working_hours: 176,
            };
            db.getManpowerConfig.mockReturnValue(mockConfig);

            const result = manpowerService.getManpowerConfig({ base: '溧阳', month: '2024-03' });

            expect(result).toEqual(mockConfig);
        });

        test('无配置时应返回默认配置', () => {
            db.getManpowerConfig.mockReturnValue(null);

            const result = manpowerService.getManpowerConfig({ base: '溧阳', month: '2024-03' });

            expect(result.base).toBe('溧阳');
            expect(result.month).toBe('2024-03');
            expect(result.personnel).toBeDefined();
        });

        test('缺少参数时应抛出错误', () => {
            expect(() => manpowerService.getManpowerConfig({}))
                .toThrow('基地和月份不能为空');
        });
    });

    describe('updateManpowerConfig', () => {
        test('应成功更新人力配置', () => {
            const input = {
                base: '溧阳',
                month: '2024-03',
                personnel: { machine_installer: 15 },
                working_hours: 180,
            };
            db.upsertManpowerConfig.mockReturnValue({ ...input, id: 'uuid-1' });

            const result = manpowerService.updateManpowerConfig(input);

            expect(result).toBeDefined();
            expect(db.upsertManpowerConfig).toHaveBeenCalled();
        });

        test('应验证工时范围', () => {
            expect(() => manpowerService.updateManpowerConfig({
                base: '溧阳',
                month: '2024-03',
                working_hours: 800,
            })).toThrow('月工时设置不合理');
        });

        test('应验证人员数量', () => {
            expect(() => manpowerService.updateManpowerConfig({
                base: '溧阳',
                month: '2024-03',
                personnel: { machine_installer: 2000 },
            })).toThrow('人数设置不合理');
        });
    });

    describe('batchUpdateManpowerConfig', () => {
        test('应批量更新多个配置', () => {
            const configs = [
                { base: '溧阳', month: '2024-03', personnel: {} },
                { base: '宁德', month: '2024-03', personnel: {} },
            ];
            db.upsertManpowerConfig.mockReturnValue({});

            const results = manpowerService.batchUpdateManpowerConfig(configs);

            expect(results).toHaveLength(2);
            expect(results[0].success).toBe(true);
        });

        test('非数组参数应抛出错误', () => {
            expect(() => manpowerService.batchUpdateManpowerConfig('not-array'))
                .toThrow('配置数据必须是数组');
        });
    });

    describe('getBaseManpowerSummary', () => {
        test('应按基地分组汇总', () => {
            db.getAllManpowerConfig.mockReturnValue([
                { base: '溧阳', month: '2024-03', personnel: { a: 5 }, working_hours: 176 },
                { base: '溧阳', month: '2024-04', personnel: { a: 6 }, working_hours: 176 },
                { base: '宁德', month: '2024-03', personnel: { b: 8 }, working_hours: 160 },
            ]);

            const result = manpowerService.getBaseManpowerSummary({});

            expect(Array.isArray(result)).toBe(true);
            expect(result.length).toBe(2);
        });

        test('应按月份过滤', () => {
            db.getAllManpowerConfig.mockReturnValue([
                { base: '溧阳', month: '2024-03', personnel: {}, working_hours: 176 },
                { base: '溧阳', month: '2024-04', personnel: {}, working_hours: 176 },
            ]);

            const result = manpowerService.getBaseManpowerSummary({ month: '2024-03' });

            expect(result[0].months).toContain('2024-03');
        });
    });

    describe('getManpowerLoadAnalysis', () => {
        test('应返回负荷分析结果', () => {
            db.getManpowerConfig.mockReturnValue({
                personnel: {
                    design_engineer: 5,
                    machine_installer: 10,
                    elec_installer: 8,
                    debugger: 6,
                },
                working_hours: 176,
            });
            db.getAllProjects.mockReturnValue([
                { base: '溧阳', machine_type: '焊接机' },
            ]);
            db.getAllMachineTypes.mockReturnValue([
                { name: '焊接机', standard_duration: { design: 30 } },
            ]);

            const result = manpowerService.getManpowerLoadAnalysis({ base: '溧阳', month: '2024-03' });

            expect(result.base).toBe('溧阳');
            expect(result.summary).toBeDefined();
            expect(result.available).toBeDefined();
            expect(result.status).toMatch(/normal|overload/);
        });
    });

    describe('getBases', () => {
        test('应返回所有基地列表', () => {
            db.getAllManpowerConfig.mockReturnValue([
                { base: '溧阳' },
                { base: '宁德' },
            ]);

            const result = manpowerService.getBases();

            expect(Array.isArray(result)).toBe(true);
            expect(result).toContain('溧阳');
            expect(result).toContain('宁德');
        });
    });

    describe('getJobTypes', () => {
        test('应返回工种列表', () => {
            const result = manpowerService.getJobTypes();

            expect(Array.isArray(result)).toBe(true);
            expect(result.length).toBeGreaterThan(0);
        });
    });

    describe('File Size Constraint (<150 lines)', () => {
        const fs = require('fs');
        const path = require('path');

        test('manpowerService.js should be less than 150 lines', () => {
            const content = fs.readFileSync(path.join(__dirname, '../../src/services/manpower/index.js'), 'utf-8');
            const lines = content.split('\n').length;
            expect(lines).toBeLessThan(150);
        });
    });
});
