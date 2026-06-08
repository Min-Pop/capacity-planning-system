/**
 * 认证路由模块
 * 处理用户认证和授权相关的API请求
 * 
 * @swagger
 * tags:
 *   name: 认证
 *   description: 用户认证和授权相关API
 */

const express = require('express');
const router = express.Router();
const authService = require('../services/auth');
const { authMiddleware, managerMiddleware: adminMiddleware } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');

/**
 * POST /api/auth/login
 * 用户登录
 * 
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: 用户登录
 *     tags: [认证]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *                 description: 用户名
 *               password:
 *                 type: string
 *                 description: 密码
 *     responses:
 *       200:
 *         description: 登录成功
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 token:
 *                   type: string
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: 用户名或密码错误
 */
router.post('/login', asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    const result = await authService.login({ username, password });

    // 兼容旧版与新版前端/测试，核心字段同时保留在根级和 data 下
    success(res, {
        token: result.token,
        expiresIn: result.expiresIn,
        user: result.user,
        data: {
            token: result.token,
            expiresIn: result.expiresIn,
            user: result.user
        }
    }, '登录成功');
}));

/**
 * POST /api/auth/import-users
 * 批量导入用户
 */
router.post('/import-users', adminMiddleware, asyncHandler(async (req, res) => {
    if (!req.files || !req.files.file) {
        return error(res, '请上传文件', 400);
    }

    const file = req.files.file;

    // 验证文件类型
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
        return error(res, '只支持Excel文件 (.xlsx, .xls)', 400);
    }

    const result = authService.importUsers(file.data);

    success(res, result, '导入成功');
}));

/**
 * GET /api/auth/profile
 * 获取当前用户信息
 */
router.get('/profile', authMiddleware, asyncHandler(async (req, res) => {
    success(res, req.user, '获取成功');
}));

/**
 * PUT /api/auth/password
 * 修改密码
 */
router.put('/password', authMiddleware, asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;

    authService.changePassword(req.user.id, { oldPassword, newPassword });

    success(res, null, '密码修改成功');
}));

// 用户管理路由（复用 /api/users 路径）

/**
 * GET /api/users
 * 获取用户列表
 */
router.get('/users/list', authMiddleware, asyncHandler(async (req, res) => {
    const { role, department, status, keyword } = req.query;

    const users = authService.getUsers({
        role,
        department,
        status,
        keyword
    });

    success(res, users, '获取成功');
}));

/**
 * PUT /api/users/:id/role
 * 设置用户权限
 */
router.put('/users/:id/role', adminMiddleware, asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;

    if (!role) {
        return error(res, '角色不能为空', 400);
    }

    const user = authService.setUserRole(id, role);

    success(res, user, '设置成功');
}));

/**
 * PUT /api/users/:id/status
 * 设置用户状态
 */
router.put('/users/:id/status', adminMiddleware, asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const user = authService.setUserStatus(id, status);

    success(res, user, '设置成功');
}));

/**
 * POST /api/users/:id/reset-password
 * 重置密码
 */
router.post('/users/:id/reset-password', adminMiddleware, asyncHandler(async (req, res) => {
    const { id } = req.params;

    const newPassword = authService.resetPassword(id);

    success(res, { newPassword }, '重置成功');
}));

module.exports = router;
