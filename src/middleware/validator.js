const { body, param, query, validationResult } = require('express-validator');

// 周次格式验证: YYYY-Wxx
const validateWeekNumber = [
    param('weekNumber')
        .matches(/^\d{4}-W\d{1,2}$/)
        .withMessage('周次格式应为: YYYY-Wxx'),
];

// 分页参数验证
const validatePagination = [
    query('page').optional().isInt({ min: 1 }).withMessage('page 必须是正整数'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit 必须是 1-100 的整数'),
];

// 登录验证
const validateLogin = [
    body('username').trim().notEmpty().withMessage('用户名不能为空'),
    body('password').trim().notEmpty().withMessage('密码不能为空'),
];

// 项目导入验证
const validateProjectImport = [
    body('weekNumber').matches(/^\d{4}-W\d{1,2}$/).withMessage('周次格式错误'),
    body('projects').isArray({ min: 1 }).withMessage('项目数组不能为空'),
];

// 处理验证错误
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: '参数验证失败',
            errors: errors.array()
        });
    }
    next();
};

module.exports = {
    validateWeekNumber,
    validatePagination,
    validateLogin,
    validateProjectImport,
    handleValidationErrors
};
