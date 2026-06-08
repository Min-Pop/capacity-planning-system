const { matchBaseFilter, normalizeBaseLabel } = require('../../src/utils/baseUtils');

describe('baseUtils', () => {
    test('should match huizhou alias with warehouse names', () => {
        expect(matchBaseFilter('惠州11仓', 'huizhou')).toBe(true);
        expect(matchBaseFilter('惠州8仓', 'huizhou')).toBe(true);
        expect(matchBaseFilter('溧阳', 'huizhou')).toBe(false);
    });

    test('should match liyang and all filters', () => {
        expect(matchBaseFilter('溧阳', 'liyang')).toBe(true);
        expect(matchBaseFilter('惠州12仓', 'all')).toBe(true);
    });

    test('should normalize display label', () => {
        expect(normalizeBaseLabel('惠州11仓')).toBe('huizhou');
        expect(normalizeBaseLabel('溧阳')).toBe('liyang');
        expect(normalizeBaseLabel('外包')).toBe('external');
    });
});
