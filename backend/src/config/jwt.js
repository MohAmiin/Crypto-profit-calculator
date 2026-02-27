const JWT_SECRET = process.env.JWT_SECRET || 'airport-ops-secret-key-2026';
const JWT_EXPIRES_IN = '24h';

module.exports = { JWT_SECRET, JWT_EXPIRES_IN };
