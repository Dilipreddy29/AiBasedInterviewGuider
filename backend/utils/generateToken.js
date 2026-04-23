const jwt = require('jsonwebtoken');

/**
 * Generates a JWT token with the given payload.
 * Token includes userId, email, and role.
 * @param {string} userId - The user's MongoDB ID
 * @param {string} email - The user's email address
 * @param {string} role - The user's role (candidate/admin)
 * @returns {string} Signed JWT token
 */
const generateToken = (userId, email, role) => {
    return jwt.sign(
        { userId, email, role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
};

/**
 * Verifies and decodes a JWT token.
 * @param {string} token - The JWT token to verify
 * @returns {object} Decoded token payload
 */
const verifyToken = (token) => {
    return jwt.verify(token, process.env.JWT_SECRET);
};

module.exports = { generateToken, verifyToken };
