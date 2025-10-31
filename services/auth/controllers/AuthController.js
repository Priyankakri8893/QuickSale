const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { isValid } = require('../../../helpers/isValid');

class AuthController {
    constructor() {
        this.JWT_SECRET = process.env.JWT_SECRET;
        this.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
    }

    register = async (req, res) => {
        try {
            const { email, password, name } = req.body;
            if (!isValid(email) || !isValid(password)) {
                return res.status(400).json({ error: 'Email and password are required' });
            }
            let passwordStrength = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;
            if (!passwordStrength.test(password)) {
                return res.status(400).json({ error: 'Password must be at least 8 characters long and contain both letters and numbers' });
            }
            const hash = await bcrypt.hash(password, 10);
            const user = new User({ email, passwordHash: hash, name });
            await user.save();
            return res.status(201).json({ message: 'User registered', id: user._id });
        } catch (err) {
            return res.status(500).json({ error: err.message });
        }
    };

    login = async (req, res) => {
        try {
            const { email, password } = req.body;
            if (!isValid(email) || !isValid(password)) {
                return res.status(400).json({ error: 'Email and password are required' });
            }
            const user = await User.findOne({ email, isDeleted: false });
            if (!user) return res.status(401).json({ error: 'Invalid credentials' });

            const valid = await bcrypt.compare(password, user.passwordHash);
            if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

            const accessToken = jwt.sign({ sub: user._id }, this.JWT_SECRET, { expiresIn: '30m' });
            const refreshToken = jwt.sign({ sub: user._id }, this.JWT_REFRESH_SECRET, { expiresIn: '7d' });
            user.refreshTokens.push(refreshToken);
            await user.save();
            return res.status(200).json({ message: 'Login successful', accessToken, refreshToken });
        } catch (error) {
            return res.status(500).json({ error: error.message });
        }
    };

    refresh = async (req, res) => {
        try {
            const { refreshToken } = req.body;
            if (!isValid(refreshToken)) {
                return res.status(400).json({ error: 'Refresh token is required' });
            }
            const decoded = jwt.verify(refreshToken, this.JWT_REFRESH_SECRET);
            const accessToken = jwt.sign({ sub: decoded.sub }, this.JWT_SECRET, { expiresIn: '30m' });
            return res.status(200).json({ message: 'Refresh successful', accessToken });
        } catch {
            return res.status(401).json({ error: 'Invalid refresh token' });
        }
    };

    logout = async (req, res) => {
        try {
            const { refreshToken } = req.body;
            if (!isValid(refreshToken)) return res.status(400).json({ error: 'Missing refresh token' });

            const decoded = jwt.verify(refreshToken, this.JWT_REFRESH_SECRET);
            const user = await User.findById(decoded.sub);
            if (!user) return res.status(400).json({ error: 'User not found' });

            user.refreshTokens = user.refreshTokens.filter((t) => t !== refreshToken);
            await user.save();
            return res.status(200).json({ message: 'Logged out successfully' });
        } catch (err) {
            return res.status(401).json({ error: 'Invalid refresh token' });
        }
    };
}

module.exports = new AuthController();
