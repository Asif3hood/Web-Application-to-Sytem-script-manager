module.exports = (req, res, next) => {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Basic ')) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // In production, use proper JWT verification
    const token = authHeader.split(' ')[1];
    const credentials = Buffer.from(token, 'base64').toString('ascii');
    const [username, password] = credentials.split(':');
    
    // Static validation (replace with database check in production)
    if (username === 'admin' && password === 'admin123') {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
};