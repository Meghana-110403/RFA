// Shared by the functions in this folder. The key is the SPOONACULAR_API_KEY
// environment variable in Vercel, so it never reaches the browser.
module.exports = async function forward(req, res, path, params) {
    res.setHeader('Cache-Control', 'no-store');
    const site = req.headers['sec-fetch-site'];
    if (site && site !== 'same-origin') return res.status(403).json({ message: 'Not allowed' });
    if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' });
    const key = (process.env.SPOONACULAR_API_KEY || '').trim();
    if (!key) return res.status(500).json({ message: 'SPOONACULAR_API_KEY is not set' });
    try {
        const upstream = await fetch(`https://api.spoonacular.com${path}?${new URLSearchParams(params)}`, {
            headers: { 'x-api-key': key }, signal: AbortSignal.timeout(9000),
        });
        if (!upstream.ok) return res.status(upstream.status).json({ message: 'Recipe service error' });
        return res.status(200).json(await upstream.json());
    } catch {
        return res.status(502).json({ message: 'Recipe service unavailable' });
    }
};
