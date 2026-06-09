import { useEffect, useState } from 'react';
import { Card, Button, Input, Badge } from '../components/ui/Card';
import axios from 'axios';

import { API_BASE_URL } from '../config/api.js';

// const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

/**
 * MachineTypes 页面 - 科技风格机型配置页
 */
export function MachineTypes() {
    const [machineTypes, setMachineTypes] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
    name: '',
    short_name: '',
    keywords: '',
    description: ''
    });

    // 获取机型列表
    const fetchMachineTypes = async () => {
    setIsLoading(true);
    try {
            const response = await axios.get(`${API_BASE_URL}/machine-types`);
            setMachineTypes(response.data.data || []);
    } catch (error) {
            console.error('获取机型失败:', error);
    } finally {
            setIsLoading(false);
    }
    };

    useEffect(() => {
    fetchMachineTypes();
    }, []);

    // 开始编辑
    const handleEdit = (type) => {
    setEditingId(type.id);
    setFormData({
            name: type.name || type.type_name || '',
            short_name: type.short_name || '',
            keywords: Array.isArray(type.keywords) ? type.keywords.join(', ') : type.keywords || '',
            description: type.description || ''
    });
    };

    // 取消编辑
    const handleCancel = () => {
    setEditingId(null);
    setFormData({ name: '', short_name: '', keywords: '', description: '' });
    };

    // 保存
    const handleSave = async () => {
    try {
            const data = {
        ...formData,
        keywords: formData.keywords.split(',').map(k => k.trim()).filter(k => k)
            };

            if (editingId === 'new') {
        await axios.post(`${API_BASE_URL}/machine-types`, data);
            } else if (editingId) {
        await axios.put(`${API_BASE_URL}/machine-types/${editingId}`, data);
            }

            setEditingId(null);
            setFormData({ name: '', keywords: '', description: '' });
            fetchMachineTypes();
    } catch (error) {
            console.error('保存失败:', error);
            alert('保存失败: ' + (error.response?.data?.error || error.message));
    }
    };

    // 删除
    const handleDelete = async (id) => {
    if (!confirm('确定要删除这个机型吗？')) return;

    try {
            await axios.delete(`${API_BASE_URL}/machine-types/${id}`);
            fetchMachineTypes();
    } catch (error) {
            console.error('删除失败:', error);
            alert('删除失败: ' + (error.response?.data?.error || error.message));
    }
    };

    // 添加新机型
    const handleAddNew = () => {
    setEditingId('new');
    setFormData({ name: '', short_name: '', keywords: '', description: '' });
    };

    return (
    <div className="space-y-6">
            {/* 页面标题 */}
            <div className="flex items-center justify-between">
        <div>
                    <h1 className="text-2xl font-bold text-gradient">⚙️ 机型配置</h1>
                    <p className="text-sm text-[#64748b] mt-1">配置机型关键字用于自动匹配项目</p>
        </div>
        <Button onClick={handleAddNew}>➕ 添加机型</Button>
            </div>

            {/* 说明 */}
            <div className="glass-card rounded-xl p-3 text-sm text-[#94a3b8]">
        <p>💡 系统会根据"工序名称"包含的关键字自动识别机型，配置准确的关键字有助于提高匹配精度。</p>
            </div>

            {/* 机型列表 */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
                    <div className="col-span-full text-center py-8 text-[#64748b]">
            <span className="flex items-center justify-center gap-2">
                            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            加载中...
            </span>
                    </div>
        ) : (
                    <>
            {machineTypes.map((type) => (
                            <Card key={type.id} className="relative" glow>
                {editingId === type.id ? (
                                    // 编辑模式
                                    <div className="space-y-3">
                    <div>
                                            <label className="block text-xs text-[#94a3b8] mb-2">机型名称</label>
                                            <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="如: 焊接机"
                                            />
                    </div>
                    <div>
                                            <label className="block text-xs text-[#94a3b8] mb-2">机型简称</label>
                                            <Input
                        value={formData.short_name}
                        onChange={(e) => setFormData({ ...formData, short_name: e.target.value })}
                        placeholder="如: 超声波"
                                            />
                    </div>
                    <div>
                                            <label className="block text-xs text-[#94a3b8] mb-2">
                        匹配关键字
                        <span className="text-[#64748b] ml-1">(用逗号分隔)</span>
                                            </label>
                                            <Input
                        value={formData.keywords}
                        onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                        placeholder="如: 焊接, 焊机, 激光焊"
                                            />
                    </div>
                    <div>
                                            <label className="block text-xs text-[#94a3b8] mb-2">描述</label>
                                            <Input
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="可选"
                                            />
                    </div>
                    <div className="flex gap-3 pt-2">
                                            <Button variant="secondary" size="sm" className="flex-1" onClick={handleCancel}>
                        取消
                                            </Button>
                                            <Button size="sm" className="flex-1" onClick={handleSave}>
                        保存
                                            </Button>
                    </div>
                                    </div>
                ) : (
                                    // 展示模式
                                    <div className="flex flex-col">
                    <div className="flex items-center justify-between gap-3">
                                            <div className="min-w-0">
                        <h3 className="text-lg font-semibold text-white truncate">
                            {type.name || type.type_name}
                        </h3>
                        {type.short_name && (
                            <p className="text-xs text-[#64748b] mt-0.5">简称: {type.short_name}</p>
                        )}
                                            </div>
                                            <div className="flex gap-1 shrink-0">
                        <button
                                                    onClick={() => handleEdit(type)}
                                                    className="p-2 text-[#94a3b8] hover:text-[#00d4ff] hover:bg-[rgba(0,212,255,0.1)] rounded-lg transition-all"
                                                    title="编辑"
                        >
                                                    ✏️
                        </button>
                        <button
                                                    onClick={() => handleDelete(type.id)}
                                                    className="p-2 text-[#94a3b8] hover:text-[#ff3366] hover:bg-[rgba(255,51,102,0.1)] rounded-lg transition-all"
                                                    title="删除"
                        >
                                                    🗑️
                        </button>
                                            </div>
                    </div>

                    <div className="mt-3">
                                            <p className="text-xs text-[#64748b] mb-1.5">关键字</p>
                                            <div className="flex flex-wrap gap-1.5">
                        {(Array.isArray(type.keywords) ? type.keywords : []).map((keyword, idx) => (
                                                    <Badge key={idx} variant="primary" className="text-xs px-2 py-0.5">
                            {keyword}
                                                    </Badge>
                        ))}
                                            </div>
                    </div>

                    {type.description && (
                                            <p className="mt-2 text-xs text-[#64748b] line-clamp-2">{type.description}</p>
                    )}
                                    </div>
                )}
                            </Card>
            ))}

            {/* 添加新机型卡片 */}
            {editingId === 'new' && (
                            <Card glow>
                <div className="space-y-3">
                                    <h3 className="text-lg font-semibold text-white">添加新机型</h3>
                                    <div>
                    <label className="block text-xs text-[#94a3b8] mb-2">机型名称</label>
                    <Input
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="如: 焊接机"
                    />
                                    </div>
                                    <div>
                    <label className="block text-xs text-[#94a3b8] mb-2">机型简称</label>
                    <Input
                                            value={formData.short_name}
                                            onChange={(e) => setFormData({ ...formData, short_name: e.target.value })}
                                            placeholder="如: 超声波"
                    />
                                    </div>
                                    <div>
                    <label className="block text-xs text-[#94a3b8] mb-2">匹配关键字</label>
                    <Input
                                            value={formData.keywords}
                                            onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                                            placeholder="如: 焊接, 焊机, 激光焊"
                    />
                                    </div>
                                    <div>
                    <label className="block text-xs text-[#94a3b8] mb-2">描述</label>
                    <Input
                                            value={formData.description}
                                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                            placeholder="可选"
                    />
                                    </div>
                                    <div className="flex gap-3 pt-2">
                    <Button variant="secondary" size="sm" className="flex-1" onClick={handleCancel}>
                                            取消
                    </Button>
                    <Button size="sm" className="flex-1" onClick={handleSave}>
                                            添加
                    </Button>
                                    </div>
                </div>
                            </Card>
            )}
                    </>
        )}
            </div>

            {/* 测试匹配 */}
            <Card title="测试关键字匹配" icon="🔍" glow>
        <KeywordTester />
            </Card>
    </div>
    );
}

/**
 * 关键字匹配测试组件
 */
function KeywordTester() {
    const [testText, setTestText] = useState('');
    const [result, setResult] = useState(null);

    const handleTest = async () => {
    try {
            const response = await axios.post(
        `${API_BASE_URL}/machine-types/test-match`,
        { text: testText }
            );
            setResult(response.data.data);
    } catch (error) {
            console.error('测试失败:', error);
    }
    };

    return (
    <div className="space-y-4">
            <div className="flex gap-4">
        <Input
                    value={testText}
                    onChange={(e) => setTestText(e.target.value)}
                    placeholder="输入工序名称，如: 顶盖焊接机"
                    className="flex-1"
        />
        <Button onClick={handleTest}>测试</Button>
            </div>
            
            {result && (
        <div className={`p-4 rounded-xl border ${result.matched ? 'bg-[rgba(0,255,136,0.05)] border-[rgba(0,255,136,0.2)]' : 'bg-[rgba(255,51,102,0.05)] border-[rgba(255,51,102,0.2)]'}`}>
                    {result.matched ? (
            <div className="text-[#00ff88]">
                            <p className="font-medium flex items-center gap-2">
                <span>✓</span> 匹配成功
                            </p>
                            <p className="text-sm mt-2">
                识别为: <span className="font-semibold text-white">{result.machineType}</span>
                            </p>
                            <p className="text-sm text-[#94a3b8] mt-1">
                匹配关键字: <Badge variant="success">{result.matchedKeyword}</Badge>
                            </p>
            </div>
                    ) : (
            <div className="text-[#ff3366]">
                            <p className="font-medium flex items-center gap-2">
                <span>✗</span> 未匹配到任何机型
                            </p>
            </div>
                    )}
        </div>
            )}
    </div>
    );
}

export default MachineTypes;
