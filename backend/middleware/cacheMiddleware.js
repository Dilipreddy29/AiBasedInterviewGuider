const cache = new Map();

const memoryCache = (durationInSeconds) => {
    return (req, res, next) => {
        if (req.method !== 'GET') return next();
        
        const key = req.originalUrl;
        const cachedResponse = cache.get(key);
        
        if (cachedResponse && Date.now() < cachedResponse.expiry) {
            return res.json(cachedResponse.data);
        }
        
        const originalJson = res.json;
        res.json = (body) => {
            cache.set(key, { data: body, expiry: Date.now() + durationInSeconds * 1000 });
            originalJson.call(res, body);
        };
        next();
    };
};

module.exports = memoryCache;
