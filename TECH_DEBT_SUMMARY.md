# 技术债务检查总结报告

**项目名称**: 产能规划与人力匹配看板系统 (WPS-Project)  
**检查日期**: 2026-04-09  
**执行检查**: AI Agent 代码审查  

---

## 执行摘要

本次全面代码审查发现了 **35项技术债务**，其中：

| 优先级 | 数量 | 风险级别 | 说明 |
|--------|------|----------|------|
| **P0** | 10 | 严重 | 安全风险、数据丢失风险，需立即修复 |
| **P1** | 15 | 高 | 代码质量、性能问题，需短期修复 |
| **P2** | 10 | 中 | 文档、规范问题，需中期改进 |

---

## P0 级别问题 - 需立即修复 (10项)

### 安全问题 (6项)

| # | 问题 | 位置 | 风险 |
|---|------|------|------|
| 1 | **密码哈希算法不安全** | `src/services/auth/password.js` | 使用简单字符串哈希，无salt，易被彩虹表攻击 |
| 2 | **JWT_SECRET 硬编码** | `src/services/auth/password.js:6` | 密钥泄漏可导致Token伪造 |
| 3 | **统计API缺少鉴权** | `src/routes/stats.js` | 敏感数据可被未授权访问 |
| 4 | **多处XSS漏洞** | `public/views/*.html` | innerHTML直接插入外部数据 |
| 5 | **Token存储在localStorage** | `public/js/auth.js` | 易受XSS攻击窃取 |
| 6 | **密码重置明文返回** | `src/routes/auth.js:152` | 新密码在响应中明文暴露 |

### 稳定性问题 (2项)

| # | 问题 | 位置 | 风险 |
|---|------|------|------|
| 7 | **全局错误处理不一致** | `src/middleware/error.js` vs `errorHandler.js` | 重复或遗漏错误处理 |
| 8 | **数据库单文件过大** | `data/db.json` (307,770行) | 损坏导致全部数据丢失 |

### 配置问题 (2项)

| # | 问题 | 位置 | 风险 |
|---|------|------|------|
| 9 | **硬编码API基础URL** | `public/js/api.js:9` | 生产配置泄漏，环境切换困难 |
| 10 | **文件上传无限制** | `src/routes/upload*.js` | 恶意文件上传、DoS风险 |

---

## P1 级别问题 - 需短期修复 (15项)

### API质量问题 (4项)

11. **请求参数缺少验证** - 大部分路由直接使用req.body/query而未验证
12. **响应格式不统一** - 至少3种不同响应格式在使用中
13. **分页实现不完整** - 只有datasets.js实现了分页
14. **TODO/FIXME未处理** - chart.js中有2个TODO注释

### 代码质量问题 (5项)

15. **过长的函数** - stageConfig.js:113函数超过50行
16. **重复代码** - upload.js和upload-real.js有大量重复逻辑
17. **硬编码魔术数字** - chart.js:141硬编码100
18. **未使用的导入** - 多个文件有未使用的import
19. **控制台日志残留** - 至少11处console.log在生产代码中

### 性能问题 (2项)

20. **缺少数据库索引** - 常用查询字段未建立索引
21. **内存泄漏风险** - 事件监听器可能未正确清理

### 安全/质量 (4项)

22. **缺少输入转义** - 用户输入直接显示无HTML转义
23. **缺少请求限流** - API无请求频率限制
24. **删除操作无确认** - 清除数据接口无二次确认
25. **JWT实现自定义** - token.js使用自定义JWT而非标准库

---

## P2 级别问题 - 需中期改进 (10项)

### 文档问题 (3项)

26. **README文档不完整** - 只有175行，缺少详细说明
27. **缺少API文档** - 无Swagger/OpenAPI文档
28. **代码注释不足** - 复杂业务逻辑缺少注释

### 架构/配置问题 (4项)

29. **路由数量过多未分组** - 83个路由分布在多个文件
30. **环境变量配置分散** - 配置分散在代码各处
31. **常量定义分散** - 部分常量硬编码在代码中
32. **文件命名不一致** - error.js和errorHandler.js命名不统一

### 质量保障 (3项)

33. **测试覆盖率不足** - 主要路由缺少集成测试
34. **缺少错误监控** - 无Sentry等错误监控工具
35. **缺少健康检查** - 无/health端点

---

## 风险矩阵

```
影响程度
    高 |  密码哈希不安全    统计API无鉴权
       |  JWT硬编码        XSS漏洞
       |  Token存储不安全
       |
    中 |  数据库单文件      错误处理不一致
       |  参数无验证        响应格式不统一
       |  文件上传无限制
       |
    低 |  文档缺失          代码规范问题
       |  命名不一致        注释不足
       +-----------------------------------
         低        中        高        极高
                    发生概率
```

---

## 修复计划建议

### 第一周 (P0安全问题)
- [ ] 1. 更换密码哈希为bcrypt
- [ ] 2. 强制JWT_SECRET从环境变量读取
- [ ] 3. 为统计路由添加鉴权中间件
- [ ] 4. 修复innerHTML XSS漏洞
- [ ] 5. Token改为httpOnly Cookie存储

### 第二周 (P0稳定性问题)
- [ ] 6. 合并统一错误处理中间件
- [ ] 7. 实施数据库自动备份机制
- [ ] 8. 配置文件上传大小和类型限制
- [ ] 9. 移除密码重置明文返回

### 第三-四周 (P1问题)
- [ ] 10. 添加请求参数验证 (Joi)
- [ ] 11. 统一API响应格式
- [ ] 12. 所有列表接口实现分页
- [ ] 13. 添加数据库索引
- [ ] 14. 消除重复代码
- [ ] 15. 清理控制台日志

### 第二月 (P2改进)
- [ ] 16. 完善README文档
- [ ] 17. 添加Swagger API文档
- [ ] 18. 提高测试覆盖率
- [ ] 19. 完成SQLite迁移
- [ ] 20. 添加错误监控

---

## 关键代码片段

### 问题1: 不安全密码哈希
```javascript
// src/services/auth/password.js:13-21
function hashPassword(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
        const char = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return 'hash_' + Math.abs(hash).toString(16);
}
```
**修复**: 使用 `const bcrypt = require('bcrypt'); bcrypt.hash(password, 10)`

### 问题3: 统计路由无鉴权
```javascript
// src/routes/stats.js:9
// const { authMiddleware } = require('../middleware/auth');  // 被注释

// 第21行，所有路由都无鉴权
router.get('/phase', asyncHandler(async (req, res) => {
```
**修复**: 取消注释并应用 `router.use(authMiddleware);`

### 问题4: XSS漏洞示例
```javascript
// public/views/analysis-demo.html:435
document.getElementById('chart4').innerHTML = html;

// public/views/weekly-report.html:516
tr.innerHTML = `
  <td>${project.contract_no}</td>  <!-- 未转义 -->
`;
```
**修复**: 使用 `textContent` 或转义函数

---

## 检查统计

| 检查项 | 检查文件数 | 发现问题 |
|--------|-----------|----------|
| 后端路由 | 14个 | 23处 |
| 前端JS/HTML | 35个 | 18处 |
| 服务层 | 20个 | 12处 |
| 配置文件 | 8个 | 5处 |
| 测试文件 | 16个 | 3处 |
| **总计** | **93个** | **61处** |

---

## 建议工具

### 安全扫描
- `npm audit` - 检查依赖漏洞
- `eslint-plugin-security` - 安全规则
- `snyk` - 漏洞扫描

### 代码质量
- `eslint` + `eslint-config-standard` - 代码规范
- `sonarqube` - 代码质量扫描
- `jscpd` - 重复代码检测

### 测试
- `jest` - 单元测试 (已使用)
- `playwright` - E2E测试 (已使用)
- `k6` - 性能测试

---

## 附录: 文件清单

### 需要立即审查的文件
1. `src/services/auth/password.js` - 密码哈希
2. `src/routes/stats.js` - 鉴权缺失
3. `public/views/import.html` - XSS漏洞
4. `public/js/auth.js` - Token存储
5. `src/middleware/error.js` - 错误处理
6. `src/routes/upload-real.js` - 上传限制

### 需要重构的文件
1. `src/routes/upload.js` + `upload-real.js` - 重复代码
2. `src/config/stageConfig.js` - 过长函数
3. `data/db.json` - 迁移到SQLite

---

**报告生成**: 2026-04-09  
**建议复查**: 2026-04-23  
**下次全面审查**: 2026-05-09
