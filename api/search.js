const forward = require('./_spoonacular');

// Only what the site itself asks for is passed on, so the key cannot be used for anything else
module.exports = (req, res) => {
    const text = name => String(req.query[name] || '').slice(0, 100);
    const whole = (name, max) => Math.min(max, Math.max(0, parseInt(req.query[name], 10) || 0));
    const params = {
        query: text('query'), cuisine: text('cuisine'), diet: text('diet'),
        maxReadyTime: whole('maxReadyTime', 600) || '',
        sort: ['popularity', 'healthiness', 'time', 'random'].includes(req.query.sort) ? req.query.sort : 'popularity',
        sortDirection: req.query.sortDirection === 'asc' ? 'asc' : 'desc',
        number: 12, offset: whole('offset', 900), instructionsRequired: true,
        addRecipeInformation: true, addRecipeInstructions: true, addRecipeNutrition: true, fillIngredients: true,
    };
    Object.keys(params).forEach(k => { if (params[k] === '') delete params[k]; });
    return forward(req, res, '/recipes/complexSearch', params);
};
