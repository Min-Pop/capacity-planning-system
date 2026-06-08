const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');
const statsService = require('../services/stats');

class StatsController {
    getPhaseStats = asyncHandler(async (req, res) => {
        const { base, startDate, endDate } = req.query;

        const result = await statsService.getPhaseStats({
            base,
            startDate,
            endDate
        });

        success(res, result, '获取成功');
    });
}

module.exports = new StatsController();
