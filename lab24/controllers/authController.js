const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserService = require('../services/userService');
const User = require('../models/user');

const JWT_SECRET = process.env.JWT_SECRET || 'lab24-jwt-secret';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'lab24-refresh-secret';
const revokedRefresh = new Set();

function signTokens(user) {
  const payload = { userId: String(user._id), email: user.email, role: user.role || 'user' };
  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '7d' });
  return { accessToken, refreshToken, expiresIn: 900 };
}

module.exports = {
  async register(ctx) {
    const body = ctx.request.body || {};
    const created = await UserService.createUser(ctx.db, {
      name: body.name,
      email: body.email,
      password: body.password,
      group_name: body.group_name || '477',
      age: body.age || 20,
      course: body.course || 3,
      role: body.role === 'admin' ? 'admin' : 'user'
    });
    const tokens = signTokens(created);
    ctx.status = 201;
    ctx.body = { data: { userId: created._id, email: created.email, role: created.role }, ...tokens };
  },

  async login(ctx) {
    const { email, password } = ctx.request.body || {};
    const user = await User.findByEmail(ctx.db, email);
    if (!user || !user.passwordHash) {
      console.log(`[AUTH] Neudachnyi vhod: ${email}`);
      ctx.status = 401;
      ctx.body = { error: 'Invalid credentials', status: 401 };
      return;
    }
    const ok = await bcrypt.compare(String(password || ''), user.passwordHash);
    if (!ok) {
      console.log(`[AUTH] Nevernyi parol: ${email}`);
      ctx.status = 401;
      ctx.body = { error: 'Invalid credentials', status: 401 };
      return;
    }
    console.log(`[AUTH] Uspeshnyi vhod: ${email}`);
    ctx.body = signTokens(user);
  },

  async refresh(ctx) {
    const { refreshToken } = ctx.request.body || {};
    if (!refreshToken || revokedRefresh.has(refreshToken)) {
      ctx.status = 401;
      ctx.body = { error: 'Invalid refresh token', status: 401 };
      return;
    }
    try {
      const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
      ctx.body = signTokens({ _id: decoded.userId, email: decoded.email, role: decoded.role });
    } catch {
      ctx.status = 401;
      ctx.body = { error: 'Expired refresh token', status: 401 };
    }
  },

  async logout(ctx) {
    const { refreshToken } = ctx.request.body || {};
    if (refreshToken) revokedRefresh.add(refreshToken);
    ctx.body = { message: 'Logged out' };
  }
};
