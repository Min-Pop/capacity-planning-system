import { useState, useCallback, useEffect } from 'react';
import { Card, Button, Select } from '../components/ui/Card';
import axios from 'axios';

import { API_BASE_URL } from '../config/api.js';

// const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

/**
 * Import 页面 - 科技风格数据导入页
 */
// 获取当前周次
const getCurrentWeek = () => {
    const now = new Date();
    const date = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const day = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - day);
    const year = date.getUTCFullYear();
    const yearStart = new Date(Date.UTC(year, 0, 1));
    const week = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
    return `${year}-W${String(week).padStart(2, '0')}`;
};

export function Import() {
    const [file, setFile] = useState(null);
    const [weekNumber, setWeekNumber] = useState(getCurrentWeek);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [useRealParser, setUseRealParser] = useState(true);
    const [isClearing, setIsClearing] = useState(false);
    const [selectedSheets, setSelectedSheets] = useState(['internal', 'external']);
    const [importHistory, setImportHistory] = useState([]);
    const [weekOptions, setWeekOptions] = useState([]);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);

    // 周次已在 useState 初始化时设置

    // 获取导入历史
    const fetchImportHistory = async () => {
    setIsLoadingHistory(true);
    try {
            const response = await axios.get(`${API_BASE_URL}/upload-real/history`);
            if (response.data.success) {
                const history = response.data.data || [];
                setImportHistory(history);

                const currentWeek = getCurrentWeek();
                const options = [...new Set([
                    ...history.map(item => item.weekNumber).filter(Boolean),
                    currentWeek
                ])].sort((a, b) => b.localeCompare(a));
                setWeekOptions(options);
                setWeekNumber(options[0] || currentWeek);
            }
    } catch (err) {
            console.error('获取导入历史失败:', err);
    } finally {
            setIsLoadingHistory(false);
    }
    };

    // 页面加载时获取历史
    useEffect(() => {
    fetchImportHistory();
    }, []);

    // 下载模板
    const handleDownloadTemplate = () => {
    const link = document.createElement('a');
    link.href = `${API_BASE_URL}/upload-real/template`;
    link.download = '交付计划导入模板.xlsx';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    };

    // 清空当前周次数据
    const handleClearWeekData = async () => {
    if (!weekNumber) {
            setError('请先填写周次');
            return;
    }
    if (!confirm(`确定要清空周次 ${weekNumber} 的所有数据吗？`)) {
            return;
    }

    setIsClearing(true);
    setError(null);

    try {
            const response = await axios.post(`${API_BASE_URL}/upload-real/clear-by-week`, {
        weekNumber
            });

            if (response.data.success) {
        setSuccess(`已清空周次 ${weekNumber} 的数据\n${response.data.message}`);
        fetchImportHistory();
            }
    } catch (err) {
            setError(err.response?.data?.error || err.message || '清空失败');
    } finally {
            setIsClearing(false);
    }
    };

    // 清空所有历史数据
    const handleClearAllHistory = async () => {
    if (!confirm('确定要清空所有导入历史吗？此操作不可恢复！')) {
            return;
    }
    if (!confirm('再次确认：将删除所有项目数据，确定继续？')) {
            return;
    }

    setIsClearing(true);
    setError(null);

    try {
            const response = await axios.post(`${API_BASE_URL}/upload-real/clear-all`, {
        confirm: 'yes'
            });

            if (response.data.success) {
        setSuccess(`已清空所有数据\n${response.data.message}`);
        fetchImportHistory();
            }
    } catch (err) {
            setError(err.response?.data?.error || err.message || '清空失败');
    } finally {
            setIsClearing(false);
    }
    };

    // 查看周次详情
    const handleViewWeek = (weekNumber) => {
    setWeekNumber(weekNumber);
    };

    // 删除指定周次数据
    const handleDeleteWeek = async (weekNumber) => {
        if (!confirm(`确定要删除周次 ${weekNumber} 的所有项目数据吗？此操作不可恢复！`)) {
            return;
        }
        try {
            const response = await axios.post(`${API_BASE_URL}/upload-real/clear-by-week`, { weekNumber });
            if (response.data.success) {
                setSuccess(`已删除周次 ${weekNumber} 的数据`);
                fetchImportHistory();
            }
        } catch (err) {
            setError(err.response?.data?.error || err.message || '删除失败');
        }
    };

    // 处理文件选择
    const handleFileChange = useCallback((e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
            setFile(selectedFile);
            setError(null);
            setSuccess(null);
            setAnalysisResult(null);
            setSelectedSheets(['internal', 'external']);
    }
    }, []);

    // 分析文件
    const handleAnalyze = async () => {
    if (!file) {
            setError('请先选择文件');
            return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
            const formData = new FormData();
            formData.append('file', file);

            const endpoint = useRealParser ? '/upload-real/analyze-real' : '/upload/analyze';
            const response = await axios.post(`${API_BASE_URL}${endpoint}`, formData, {
        headers: {
                    'Content-Type': 'multipart/form-data',
        },
        timeout: 60000
            });

            if (!response.data.success) {
        throw new Error(response.data.error);
            }

            setAnalysisResult(response.data);
    } catch (err) {
            setError(err.response?.data?.error || err.message || '文件分析失败');
    } finally {
            setIsAnalyzing(false);
    }
    };

    // 处理表选择切换
    const handleSheetToggle = (sheetType) => {
    setSelectedSheets(prev => {
            if (prev.includes(sheetType)) {
        if (prev.length > 1) {
                    return prev.filter(s => s !== sheetType);
        }
        return prev;
            }
            return [...prev, sheetType];
    });
    };

    // 确认导入
    const handleImport = async () => {
    if (!analysisResult?.data?.tempId) {
            setError('请先分析文件');
            return;
    }

    if (selectedSheets.length === 0) {
            setError('请至少选择一个工作表');
            return;
    }

    setIsImporting(true);
    setError(null);

    try {
            const endpoint = useRealParser ? '/upload-real/confirm-real' : '/upload/confirm';
            const response = await axios.post(`${API_BASE_URL}${endpoint}`, {
        tempId: analysisResult.data.tempId,
        weekNumber,
        selectedSheets
            }, {
        timeout: 120000
            });

            if (!response.data.success) {
        throw new Error(response.data.error);
            }

            const result = response.data.data || response.data;
            const log = result.log || [];
            const projectsCount = Number(result.stats?.projectsCount ?? result.projectsCount);

            if (!Number.isFinite(projectsCount)) {
                throw new Error('导入成功，但服务器未返回导入数量，请刷新导入历史确认');
            }

            const detailLog = log.filter(item => !/^成功导入\s+\d+\s+个项目$/.test(item));
            let successMsg = `成功导入 ${projectsCount} 条项目数据`;
            if (detailLog.length > 0) {
        successMsg += '\n\n' + detailLog.join('\n');
            }
            setSuccess(successMsg);
            setFile(null);
            setAnalysisResult(null);
            const fileInput = document.querySelector('input[type="file"]');
            if (fileInput) fileInput.value = '';
            fetchImportHistory();
    } catch (err) {
            setError(err.response?.data?.error || err.message || '导入失败');
    } finally {
            setIsImporting(false);
    }
    };

    return (
    <div className="space-y-6">
            {/* 页面标题 */}
            <div className="flex items-center justify-between">
        <div>
                    <h1 className="text-2xl font-bold text-gradient">📥 数据导入</h1>
                    <p className="text-sm text-[#64748b] mt-1">导入项目数据，支持Excel文件解析</p>
        </div>
        <div className="flex gap-3">
                    <Button 
            variant="secondary" 
            onClick={handleClearWeekData}
            disabled={isClearing || !weekNumber}
                    >
            {isClearing ? '⏳ 清空中...' : '🗑️ 清空本周数据'}
                    </Button>
                    <Button variant="secondary" onClick={handleDownloadTemplate}>
            📄 下载模板
                    </Button>
        </div>
            </div>

            {/* 解析器选择 */}
            <div className="glass-card rounded-xl p-4 flex items-center gap-6">
        <span className="text-sm text-[#94a3b8]">导入模式:</span>
        <label className="flex items-center gap-2 cursor-pointer group">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${useRealParser ? 'border-[#00d4ff] bg-[#00d4ff]' : 'border-[#475569]'}`}>
            {useRealParser && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                    <input
            type="radio"
            checked={useRealParser}
            onChange={() => setUseRealParser(true)}
            className="hidden"
                    />
                    <span className={`text-sm transition-colors ${useRealParser ? 'text-white' : 'text-[#94a3b8] group-hover:text-white'}`}>标准格式（推荐）</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer group">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${!useRealParser ? 'border-[#00d4ff] bg-[#00d4ff]' : 'border-[#475569]'}`}>
            {!useRealParser && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                    <input
            type="radio"
            checked={!useRealParser}
            onChange={() => setUseRealParser(false)}
            className="hidden"
                    />
                    <span className={`text-sm transition-colors ${!useRealParser ? 'text-white' : 'text-[#94a3b8] group-hover:text-white'}`}>兼容模式</span>
        </label>
            </div>

            {/* 步骤 1: 选择文件 */}
            <Card title="步骤 1: 选择文件" icon="📄" glow>
        <div className="space-y-5">
                    <div>
            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">
                            周次 <span className="text-[#ff3366]">*</span>
            </label>
            <Select
                            className="w-48"
                            value={weekNumber}
                            onChange={(e) => setWeekNumber(e.target.value)}
            >
                            {weekOptions.map(week => (
                                <option key={week} value={week}>{week}</option>
                            ))}
            </Select>
                    </div>

                    <div>
            <label className="block text-sm text-[#94a3b8] mb-2 font-medium">
                            Excel 文件 <span className="text-[#ff3366]">*</span>
            </label>
            <label className="block">
                            <div className="border-2 border-dashed border-[rgba(0,212,255,0.2)] rounded-xl p-10 text-center cursor-pointer hover:border-[rgba(0,212,255,0.5)] hover:bg-[rgba(0,212,255,0.02)] transition-all group">
                {file ? (
                                    <div className="text-[#94a3b8]">
                    <span className="text-3xl">📊</span>
                    <p className="mt-3 font-medium text-white">{file.name}</p>
                    <p className="text-sm text-[#64748b] mt-1">
                                            {(file.size / 1024).toFixed(2)} KB
                    </p>
                                    </div>
                ) : (
                                    <div className="text-[#64748b]">
                    <span className="text-4xl group-hover:scale-110 transition-transform inline-block">📁</span>
                    <p className="mt-3 font-medium">点击或拖拽文件到此处</p>
                    <p className="text-sm mt-1">支持 .xlsx, .xls 格式</p>
                                    </div>
                )}
                <input
                                    type="file"
                                    accept=".xlsx,.xls"
                                    className="hidden"
                                    onChange={handleFileChange}
                />
                            </div>
            </label>
                    </div>

                    <Button
            onClick={handleAnalyze}
            disabled={!file || isAnalyzing}
            className="w-full h-11"
                    >
            {isAnalyzing ? (
                            <span className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                分析中...
                            </span>
            ) : '🔍 分析文件'}
                    </Button>
        </div>
            </Card>

            {/* 步骤 2: 预览数据 */}
            {analysisResult && (
        <Card title="步骤 2: 预览数据" icon="👁️" glow>
                    <div className="space-y-5">
            <div className="grid grid-cols-4 gap-4">
                            <div className="glass-card rounded-xl p-4 text-center border-glow">
                <p className="text-2xl font-bold text-[#00d4ff]">
                                    {analysisResult.data?.stats?.projectCount || 0}
                </p>
                <p className="text-sm text-[#64748b] mt-1">项目总数</p>
                            </div>
                            <div className="glass-card rounded-xl p-4 text-center border-glow">
                <p className="text-2xl font-bold text-[#00ff88]">
                                    {analysisResult.data?.stats?.internalCount || 0}
                </p>
                <p className="text-sm text-[#64748b] mt-1">对内交付计划</p>
                            </div>
                            <div className="glass-card rounded-xl p-4 text-center border-glow">
                <p className="text-2xl font-bold text-[#7c3aed]">
                                    {analysisResult.data?.stats?.externalCount || 0}
                </p>
                <p className="text-sm text-[#64748b] mt-1">对外交付计划</p>
                            </div>
                            <div className="glass-card rounded-xl p-4 text-center border-glow">
                <p className="text-2xl font-bold text-[#f59e0b]">
                                    {analysisResult.data?.validation?.warnings?.filter(w => !w.includes('：')).length || 0}
                </p>
                <p className="text-sm text-[#64748b] mt-1">警告</p>
                            </div>
            </div>

            {analysisResult.data?.validation?.warnings?.length > 0 && (
                            <div className="p-4 rounded-xl bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)]">
                <p className="text-sm text-[#f59e0b] font-medium flex items-center gap-2">
                                    <span>⚠️</span> 警告
                </p>
                <ul className="text-sm text-[#f59e0b]/80 mt-2 list-disc list-inside space-y-1">
                                    {analysisResult.data.validation.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                                    ))}
                </ul>
                            </div>
            )}

            {/* 工作表选择 */}
            <div className="glass-card rounded-xl p-4">
                            <p className="text-sm text-[#94a3b8] mb-3">📋 选择要导入的工作表：</p>
                            <div className="flex gap-4">
                {analysisResult.data?.stats?.internalCount > 0 && (
                                    <label className="flex-1 flex items-center gap-3 cursor-pointer glass-card rounded-lg p-4 hover:border-[rgba(0,212,255,0.3)] transition-all group">
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${selectedSheets.includes('internal') ? 'border-[#00ff88] bg-[#00ff88]' : 'border-[#475569] group-hover:border-[#00d4ff]'}`}>
                                            {selectedSheets.includes('internal') && <svg className="w-3 h-3 text-[#0a0e1a]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                    </div>
                    <input
                                            type="checkbox"
                                            checked={selectedSheets.includes('internal')}
                                            onChange={() => handleSheetToggle('internal')}
                                            className="hidden"
                    />
                    <div>
                                            <p className="text-sm font-medium text-white">对内交付计划</p>
                                            <p className="text-xs text-[#64748b]">{analysisResult.data.stats.internalCount} 个项目</p>
                    </div>
                                    </label>
                )}
                {analysisResult.data?.stats?.externalCount > 0 && (
                                    <label className="flex-1 flex items-center gap-3 cursor-pointer glass-card rounded-lg p-4 hover:border-[rgba(124,58,237,0.3)] transition-all group">
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${selectedSheets.includes('external') ? 'border-[#7c3aed] bg-[#7c3aed]' : 'border-[#475569] group-hover:border-[#7c3aed]'}`}>
                                            {selectedSheets.includes('external') && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                    </div>
                    <input
                                            type="checkbox"
                                            checked={selectedSheets.includes('external')}
                                            onChange={() => handleSheetToggle('external')}
                                            className="hidden"
                    />
                    <div>
                                            <p className="text-sm font-medium text-white">对外交付计划</p>
                                            <p className="text-xs text-[#64748b]">{analysisResult.data.stats.externalCount} 个项目</p>
                    </div>
                                    </label>
                )}
                            </div>
                            {selectedSheets.length === 0 && (
                <p className="text-xs text-[#ff3366] mt-3 flex items-center gap-1">
                                    <span>⚠️</span> 请至少选择一个工作表
                </p>
                            )}
            </div>

            {analysisResult.preview && analysisResult.preview.length > 0 && (
                            <div className="overflow-x-auto">
                <p className="text-sm text-[#94a3b8] mb-2">预览数据（前5条）：</p>
                <table className="tech-table">
                                    <thead>
                    <tr>
                                            <th>来源</th>
                                            <th>合同名称</th>
                                            <th>工序名称</th>
                                            <th>区域</th>
                                            <th>基地</th>
                                            <th>满足发货</th>
                                            <th>计划发货</th>
                    </tr>
                                    </thead>
                                    <tbody>
                    {analysisResult.preview.slice(0, 5).map((row, idx) => (
                                            <tr key={idx}>
                        <td>
                                                    <span className={`badge ${row.sheet_source?.includes('对外') ? 'bg-tech-purple text-[#7c3aed] border-[rgba(124,58,237,0.3)]' : 'bg-tech-green text-[#00ff88] border-[rgba(0,255,136,0.3)]'}`}>
                            {row.sheet_source?.includes('对外') ? '对外' : '对内'}
                                                    </span>
                        </td>
                        <td className="text-[#00d4ff]">{row.contract_no || '-'}</td>
                        <td>{row.process_name || '-'}</td>
                        <td>{row.region || '-'}</td>
                        <td>{row.base || '-'}</td>
                        <td className="text-[#64748b]">{row.ship_ready_date || '-'}</td>
                        <td className="text-[#64748b]">{row.ship_plan_date || '-'}</td>
                                            </tr>
                    ))}
                                    </tbody>
                </table>
                {analysisResult.preview.length > 5 && (
                                    <p className="text-center text-sm text-[#64748b] mt-3">
                    还有 {analysisResult.preview.length - 5} 条数据...
                                    </p>
                )}
                            </div>
            )}

            <div className="flex gap-4 pt-2">
                            <Button
                variant="secondary"
                className="flex-1 h-11"
                onClick={() => {
                                    setFile(null);
                                    setAnalysisResult(null);
                                    setSelectedSheets(['internal', 'external']);
                }}
                            >
                重新选择
                            </Button>
                            <Button
                className="flex-1 h-11"
                onClick={handleImport}
                disabled={isImporting || selectedSheets.length === 0}
                            >
                {isImporting ? (
                                    <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    导入中...
                                    </span>
                ) : `✓ 确认导入 (${
                                    (selectedSheets.includes('internal') ? analysisResult.data?.stats?.internalCount || 0 : 0) +
                                    (selectedSheets.includes('external') ? analysisResult.data?.stats?.externalCount || 0 : 0)
                } 条)`}
                            </Button>
            </div>
                    </div>
        </Card>
            )}

            {/* 全局导入遮罩层 */}
            {isImporting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="glass-card rounded-2xl p-8 text-center border border-[rgba(0,212,255,0.2)] shadow-[0_0_40px_rgba(0,212,255,0.15)] max-w-sm mx-4">
            <div className="relative w-16 h-16 mx-auto mb-4">
                            <div className="absolute inset-0 rounded-full border-4 border-[rgba(0,212,255,0.1)]" />
                            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-[#00d4ff] animate-spin" />
                            <div className="absolute inset-2 rounded-full border-4 border-transparent border-t-[#7c3aed] animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">正在导入数据</h3>
            <p className="text-sm text-[#64748b] mb-1">请勿关闭页面或刷新</p>
            <p className="text-xs text-[#00d4ff]">数据量较大时可能需要 5-10 秒</p>
                    </div>
        </div>
            )}

            {/* 错误提示 */}
            {error && (
        <div className="p-4 rounded-xl bg-[rgba(255,51,102,0.1)] border border-[rgba(255,51,102,0.2)] text-[#ff3366]">
                    <p className="font-medium flex items-center gap-2">
            <span>❌</span> 错误
                    </p>
                    <p className="text-sm mt-1">{error}</p>
        </div>
            )}

            {/* 成功提示 */}
            {success && (
        <div className="p-4 rounded-xl bg-[rgba(0,255,136,0.1)] border border-[rgba(0,255,136,0.2)] text-[#00ff88]">
                    <p className="font-medium flex items-center gap-2">
            <span>✅</span> {success.includes('删除') || success.includes('清空') ? '操作成功' : '导入成功'}
                    </p>
                    <div className="text-sm mt-2 whitespace-pre-line">{success}</div>
        </div>
            )}

            {/* 导入说明 */}
            <Card title="导入说明" icon="ℹ️" glow>
        <div className="text-sm text-[#94a3b8] space-y-2">
                    <p>1. 支持的文件格式：.xlsx, .xls</p>
                    <p>2. 推荐使用 <strong className="text-white">"标准格式"</strong> 模式导入"每周二：更新各项目内（外）交付计划.xlsx"文件</p>
                    <p>3. 必须包含的字段：</p>
                    <ul className="list-disc list-inside ml-4 space-y-1 text-[#64748b]">
            <li>合同名称 / 合同号</li>
            <li>工序名称</li>
            <li>区域/拉线</li>
            <li>计划发货时间</li>
                    </ul>
                    <p>4. 日期格式支持：2024-03-15 或 Excel 日期格式</p>
                    <p>5. <strong className="text-white">周次替换：</strong>重复导入同一周次时会原子替换该周快照</p>
                    <p>6. <strong className="text-white">自动去重：</strong>正式合同按合同号，未评审项目按客户、区域、拉线、工序和批次去重</p>
                    <p>7. 没有模板文件？点击上方"下载模板"按钮获取</p>
        </div>
            </Card>

            {/* 导入历史 */}
            <Card 
        title="📚 导入历史" 
        icon=""
        actions={
                    importHistory.length > 0 && (
            <Button 
                            variant="secondary" 
                            size="sm"
                            onClick={handleClearAllHistory}
                            disabled={isClearing}
            >
                            {isClearing ? '⏳ 清空中...' : '🗑️ 清空所有'}
            </Button>
                    )
        }
        glow
            >
        {isLoadingHistory ? (
                    <div className="py-8 text-center text-[#64748b]">加载中...</div>
        ) : importHistory.length === 0 ? (
                    <div className="py-8 text-center text-[#64748b]">
            <p className="text-4xl mb-2">📭</p>
            <p>暂无导入历史</p>
                    </div>
        ) : (
                    <div className="overflow-x-auto">
            <table className="tech-table">
                            <thead>
                <tr>
                                    <th>周次</th>
                                    <th>导入时间</th>
                                    <th>文件名</th>
                                    <th className="text-center">记录数</th>
                                    <th className="text-center">惠州</th>
                                    <th className="text-center">溧阳</th>
                                    <th className="text-center">操作</th>
                </tr>
                            </thead>
                            <tbody>
                {importHistory.map((item, idx) => (
                                    <tr key={idx}>
                    <td>
                                            <span className="badge badge-primary">
                        📅 {item.weekNumber}
                                            </span>
                    </td>
                    <td className="text-white">
                                            {item.importedAt ? new Date(item.importedAt).toLocaleString('zh-CN') : '-'}
                    </td>
                    <td className="text-[#64748b] truncate max-w-[200px]">
                                            {item.fileName || '-'}
                    </td>
                    <td className="text-center font-medium text-white">
                                            {item.count}
                    </td>
                    <td className="text-center text-[#00ff88]">
                                            {item.huizhou || '-'}
                    </td>
                    <td className="text-center text-[#7c3aed]">
                                            {item.liyang || '-'}
                    </td>
                    <td className="text-center">
                                            <div className="flex gap-1 justify-center">
                        <Button 
                            variant="secondary" 
                            size="sm"
                            onClick={() => handleViewWeek(item.weekNumber)}
                        >
                            查看
                        </Button>
                        <Button 
                            variant="danger" 
                            size="sm"
                            onClick={() => handleDeleteWeek(item.weekNumber)}
                        >
                            删除
                        </Button>
                                            </div>
                    </td>
                                    </tr>
                ))}
                            </tbody>
            </table>
                    </div>
        )}
            </Card>
    </div>
    );
}

export default Import;
