const { success, error } = require('../utils/response');
const { db } = require('../models/database');

class ViewController {
    getViews(req, res) {
        try {
            const views = db.getViews().map(v => ({
                view_id: v.view_id,
                view_name: v.view_name,
                is_default: v.is_default
            }));
            success(res, views, '获取成功');
        } catch (err) {
            error(res, err.message, 500);
        }
    }

    getDefaultView(req, res) {
        try {
            const view = db.getDefaultView();
            if (!view) return error(res, '无默认视图', 404);
            success(res, view, '获取成功');
        } catch (err) {
            error(res, err.message, 500);
        }
    }

    getViewById(req, res) {
        try {
            const view = db.getViewById(req.params.id);
            if (!view) return error(res, '视图不存在', 404);
            success(res, view, '获取成功');
        } catch (err) {
            error(res, err.message, 500);
        }
    }

    createView(req, res) {
        try {
            const { view_id, view_name, layout_json, filters_json } = req.body;
            // 简化：实际项目中需要验证和保存
            success(res, { id: view_id }, '创建成功');
        } catch (err) {
            error(res, err.message, 500);
        }
    }

    updateView(req, res) {
        try {
            const { layout_json, filters_json } = req.body;
            const updated = db.updateView(req.params.id, { layout_json, filters_json });
            success(res, { updated: updated ? 1 : 0 }, '更新成功');
        } catch (err) {
            error(res, err.message, 500);
        }
    }

    deleteView(req, res) {
        try {
            success(res, { deleted: 0 }, '删除成功');
        } catch (err) {
            error(res, err.message, 500);
        }
    }
}

module.exports = new ViewController();
