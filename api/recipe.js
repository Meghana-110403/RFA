const forward = require('./_spoonacular');

module.exports = (req, res) => {
    const id = String(req.query.id || '');
    if (!/^\d{1,10}$/.test(id)) return res.status(400).json({ message: 'Unknown recipe' });
    return forward(req, res, `/recipes/${id}/information`, { includeNutrition: true });
};
