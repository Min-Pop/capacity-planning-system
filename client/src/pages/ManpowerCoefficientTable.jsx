import { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Card, Button } from '../components/ui/Card';

import { API_BASE_URL } from '../config/api.js';

// const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

const STAGE_KEYS = ['design', 'purchase', 'machine_install', 'elec_install', 'debug'];
const STAGE_HEADERS = {
    design: '设计',
    purchase: '采购',
    machine_install: '机装',
    elec_install: '电装',
    debug: '调试'
};

/**
 * 机型系数批量配置表格
 * 支持：Tab切换、Enter下一行、Excel复制粘贴、批量保存
 */
export function ManpowerCoefficientTable() {
    const [machineTypes, setMachineTypes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState(null);
    const [hasChanges, setHasChanges] = useState(false);
    const [filter, setFilter] = useState('');

    // 编辑数据：id -> { coefficients }
    const [editData, setEditData] = useState({});
    const inputRefs = useRef({});
    const tableRef = useRef(null);

    // 加载机型列表
    const fetchMachineTypes = useCallback(async () => {
        setLoading(true);
        try {
            const res = await axios.get(`${API_BASE_URL}/machine-types`);
            const types = res.data.data || [];
            setMachineTypes(types);
            // 初始化编辑数据
            const init = {};
            types.forEach(mt => {
                init[mt.id] = { ...mt.coefficients };
            });
            setEditData(init);
            setHasChanges(false);
        } catch (e) {
            console.error('加载机型失败', e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchMachineTypes();
    }, [fetchMachineTypes]);

    // 过滤后的机型列表
    const filteredTypes = machineTypes.filter(mt => {
        if (!filter) return true;
        const f = filter.toLowerCase();
        return (mt.name || '').toLowerCase().includes(f) ||
               (mt.category || '').toLowerCase().includes(f);
    });

    // 生成单元格ref key
    const cellKey = (rowIndex, stageKey) => `${rowIndex}-${stageKey}`;

    // 聚焦到指定单元格
    const focusCell = (rowIndex, stageKey) => {
        const key = cellKey(rowIndex, stageKey);
        const el = inputRefs.current[key];
        if (el) {
            el.focus();
            el.select();
        }
    };

    // 处理单元格值变更
    const handleCellChange = (id, stageKey, value) => {
        const num = parseFloat(value);
        setEditData(prev => {
            const prevCoeff = prev[id] || {};
            if (prevCoeff[stageKey] === num) return prev;
            return {
                ...prev,
                [id]: { ...prevCoeff, [stageKey]: isNaN(num) ? 0 : num }
            };
        });
        setHasChanges(true);
    };

    // 键盘导航：Tab右移，Shift+Tab左移，Enter下移
    const handleKeyDown = (e, rowIndex, stageKey) => {
        const stages = STAGE_KEYS;
        const stageIdx = stages.indexOf(stageKey);
        const maxRow = filteredTypes.length - 1;

        if (e.key === 'Tab') {
            e.preventDefault();
            if (e.shiftKey) {
                // 左移
                if (stageIdx > 0) {
                    focusCell(rowIndex, stages[stageIdx - 1]);
                } else if (rowIndex > 0) {
                    focusCell(rowIndex - 1, stages[stages.length - 1]);
                }
            } else {
                // 右移
                if (stageIdx < stages.length - 1) {
                    focusCell(rowIndex, stages[stageIdx + 1]);
                } else if (rowIndex < maxRow) {
                    focusCell(rowIndex + 1, stages[0]);
                }
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (rowIndex < maxRow) {
                focusCell(rowIndex + 1, stageKey);
            }
        }
    };

    // 处理粘贴事件（Excel风格）
    const handlePaste = (e, startRowIndex, startStageKey) => {
        e.preventDefault();
        const text = e.clipboardData.getData('text/plain');
        if (!text) return;

        // 解析制表符分隔数据（行以换行分隔，列以制表符分隔）
        const rows = text.split(/\r?\n/).filter(r => r.trim() !== '');
        if (rows.length === 0) return;

        const startStageIdx = STAGE_KEYS.indexOf(startStageKey);
        if (startStageIdx < 0) return;

        setEditData(prev => {
            const next = { ...prev };
            rows.forEach((rowText, rowOffset) => {
                const targetRowIdx = startRowIndex + rowOffset;
                if (targetRowIdx >= filteredTypes.length) return;

                const targetId = filteredTypes[targetRowIdx].id;
                const cols = rowText.split('\t');

                cols.forEach((colText, colOffset) => {
                    const targetStageIdx = startStageIdx + colOffset;
                    if (targetStageIdx >= STAGE_KEYS.length) return;

                    const stageKey = STAGE_KEYS[targetStageIdx];
                    const val = parseFloat(colText.trim());
                    if (!isNaN(val)) {
                        next[targetId] = { ...next[targetId], [stageKey]: val };
                    }
                });
            });
            return next;
        });
        setHasChanges(true);
    };

    // 批量保存
    const handleSave = async () => {
        if (!hasChanges) return;

        // 收集有变更的数据
        const updates = [];
        machineTypes.forEach(mt => {
            const original = mt.coefficients || {};
            const edited = editData[mt.id] || {};
            const hasDiff = STAGE_KEYS.some(k => (original[k] || 0) !== (edited[k] || 0));
            if (hasDiff) {
                updates.push({ id: mt.id, coefficients: edited });
            }
        });

        if (updates.length === 0) {
            setHasChanges(false);
            return;
        }

        setSaving(true);
        setSaveStatus(null);
        try {
            const res = await axios.put(`${API_BASE_URL}/machine-types/batch-coefficients`, { updates });
            if (res.data.success) {
                setSaveStatus('success');
                setHasChanges(false);
                // 更新本地数据
                setMachineTypes(prev => prev.map(mt => {
                    const updated = updates.find(u => u.id === mt.id);
                    if (updated) {
                        return { ...mt, coefficients: { ...mt.coefficients, ...updated.coefficients } };
                    }
                    return mt;
                }));
                setTimeout(() => setSaveStatus(null), 2000);
            } else {
                throw new Error(res.data.message || '保存失败');
            }
        } catch (err) {
            console.error('批量保存失败', err);
            setSaveStatus('error');
            setTimeout(() => setSaveStatus(null), 3000);
        } finally {
            setSaving(false);
        }
    };

    // 复制当前表格数据为制表符格式（便于粘贴到Excel）
    const handleCopyAll = () => {
        const lines = filteredTypes.map(mt => {
            const coeff = editData[mt.id] || mt.coefficients || {};
            return STAGE_KEYS.map(k => coeff[k] ?? 1.0).join('\t');
        });
        const text = lines.join('\n');
        navigator.clipboard.writeText(text).then(() => {
            setSaveStatus('copied');
            setTimeout(() => setSaveStatus(null), 1500);
        });
    };

    // 获取单元格显示值
    const getCellValue = (mt, stageKey) => {
        const edited = editData[mt.id];
        if (edited && edited[stageKey] !== undefined) {
            return String(edited[stageKey]);
        }
        return String(mt.coefficients?.[stageKey] ?? 1.0);
    };

    // 判断单元格是否被修改
    const isModified = (mt, stageKey) => {
        const original = mt.coefficients?.[stageKey] ?? 1.0;
        const edited = editData[mt.id]?.[stageKey];
        return edited !== undefined && edited !== original;
    };

    return (
        <Card title="机型人力系数配置" icon="⚙️" glow>
            <div className="space-y-4">
                {/* 工具栏 */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <input
                            type="text"
                            placeholder="🔍 搜索机型或分类..."
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            className="px-3 py-1.5 rounded-lg bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.1)] text-sm text-white placeholder-[#64748b] focus:outline-none focus:border-[#00d4ff] w-56"
                        />
                        <span className="text-xs text-[#64748b]">
                            共 {machineTypes.length} 种机型，显示 {filteredTypes.length} 种
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={handleCopyAll} title="复制全部系数到剪贴板（可粘贴到Excel）">
                            📋 复制全部
                        </Button>
                        <Button
                            variant={hasChanges ? 'primary' : 'secondary'}
                            size="sm"
                            onClick={handleSave}
                            disabled={saving || !hasChanges}
                        >
                            {saving ? '保存中...' : hasChanges ? '💾 保存修改' : '已保存'}
                        </Button>
                    </div>
                </div>

                {/* 状态提示 */}
                {saveStatus === 'success' && (
                    <div className="text-xs text-[#00ff88] bg-[rgba(0,255,136,0.1)] px-3 py-1.5 rounded">✅ 保存成功</div>
                )}
                {saveStatus === 'error' && (
                    <div className="text-xs text-[#ff3366] bg-[rgba(255,51,102,0.1)] px-3 py-1.5 rounded">❌ 保存失败</div>
                )}
                {saveStatus === 'copied' && (
                    <div className="text-xs text-[#00d4ff] bg-[rgba(0,212,255,0.1)] px-3 py-1.5 rounded">📋 已复制到剪贴板</div>
                )}

                {/* 操作提示 */}
                <div className="text-xs text-[#64748b] flex flex-wrap gap-x-4 gap-y-1">
                    <span>💡 Tab/Shift+Tab 左右移动</span>
                    <span>💡 Enter 下一行同列</span>
                    <span>💡 支持从 Excel 直接复制粘贴</span>
                    <span>💡 修改后单元格会<span className="text-[#f59e0b]">高亮</span>显示</span>
                </div>

                {/* 表格 */}
                {loading ? (
                    <div className="text-[#64748b] py-10 text-center">加载中...</div>
                ) : (
                    <div className="overflow-x-auto max-h-[520px] overflow-y-auto rounded-lg border border-[rgba(255,255,255,0.08)]">
                        <table className="tech-table" ref={tableRef}>
                            <thead className="sticky top-0 z-10">
                                <tr>
                                    <th className="text-left w-40">机型名称</th>
                                    <th className="text-left w-20">分类</th>
                                    {STAGE_KEYS.map(k => (
                                        <th key={k} className="text-center w-24">{STAGE_HEADERS[k]}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {filteredTypes.map((mt, rowIndex) => (
                                    <tr key={mt.id} className="hover:bg-[rgba(0,212,255,0.05)]">
                                        <td className="text-left">
                                            <div className="font-medium text-white text-sm">{mt.name}</div>
                                            {mt.short_name && mt.short_name !== mt.name && (
                                                <div className="text-xs text-[#64748b]">{mt.short_name}</div>
                                            )}
                                        </td>
                                        <td className="text-left">
                                            <span className="text-xs px-2 py-0.5 rounded bg-[rgba(255,255,255,0.08)] text-[#94a3b8]">
                                                {mt.category || '其他'}
                                            </span>
                                        </td>
                                        {STAGE_KEYS.map(stageKey => {
                                            const key = cellKey(rowIndex, stageKey);
                                            const modified = isModified(mt, stageKey);
                                            return (
                                                <td key={stageKey} className="text-center">
                                                    <input
                                                        ref={el => { inputRefs.current[key] = el; }}
                                                        type="number"
                                                        step="0.1"
                                                        min="0"
                                                        value={getCellValue(mt, stageKey)}
                                                        onChange={(e) => handleCellChange(mt.id, stageKey, e.target.value)}
                                                        onKeyDown={(e) => handleKeyDown(e, rowIndex, stageKey)}
                                                        onPaste={(e) => handlePaste(e, rowIndex, stageKey)}
                                                        onFocus={(e) => e.target.select()}
                                                        className={`w-full text-center bg-transparent border-none text-sm py-1 px-1 rounded focus:outline-none focus:ring-1 focus:ring-[#00d4ff] transition-colors ${
                                                            modified
                                                                ? 'text-[#f59e0b] bg-[rgba(245,158,11,0.1)]'
                                                                : 'text-[#e2e8f0]'
                                                        }`}
                                                        style={{ MozAppearance: 'textfield' }}
                                                    />
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                                {filteredTypes.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="text-center text-[#64748b] py-8">
                                            没有找到匹配的机型
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </Card>
    );
}

export default ManpowerCoefficientTable;
