const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');
const importService = require('../services/import');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../../uploads/temp');

class ImportController {
    analyze = asyncHandler(async (req, res) => {
        if (!req.files || !req.files.file) {
            return error(res, '请上传文件', 400);
        }

        const file = req.files.file;

        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const filePath = path.join(uploadDir, `${Date.now()}_${file.name}`);
        await file.mv(filePath);

        const result = await importService.analyze(filePath);
        result.tempFilePath = filePath;

        success(res, result, '分析成功');
    });

    confirm = asyncHandler(async (req, res) => {
        const { tempFilePath, weekNumber, weekStart, weekEnd } = req.body;

        if (!tempFilePath || !weekNumber) {
            return error(res, '缺少必要参数', 400);
        }

        const result = await importService.confirmImport(tempFilePath, {
            weekNumber,
            weekStart,
            weekEnd
        });

        if (fs.existsSync(tempFilePath)) {
            fs.unlinkSync(tempFilePath);
        }

        success(res, result, '导入成功');
    });
}

module.exports = new ImportController();
