const Router = require('@koa/router');
const Joi = require('joi');
const userCtrl = require('../controllers/userController');
const authCtrl = require('../controllers/authController');
const { validateBody, validateQuery, authMiddleware, requireRole } = require('../middleware');

const router = new Router({ prefix: '/api' });

const userSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  group_name: Joi.string().pattern(/^\d{3}$|^BBMO-\d{2}-\d{2}$/).required(),
  age: Joi.number().integer().min(16).max(100).optional(),
  course: Joi.number().integer().min(1).max(4).optional(),
  password: Joi.string().min(4).optional(),
  role: Joi.string().valid('user', 'admin', 'moderator').optional()
});

const querySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  sort: Joi.string().valid('name', '-name', 'age', '-age', 'created_at', '-created_at').optional(),
  group_name: Joi.string().optional(),
  course: Joi.number().integer().optional(),
  age_min: Joi.number().integer().optional(),
  age_max: Joi.number().integer().optional(),
  search: Joi.string().optional()
});

router.post('/auth/register', authCtrl.register);
router.post('/auth/login', authCtrl.login);
router.post('/auth/refresh', authCtrl.refresh);
router.post('/auth/logout', authCtrl.logout);

router.get('/users/stats', userCtrl.stats);
router.get('/users/search', userCtrl.search);
router.get('/users/export', userCtrl.exportCsv);
router.get('/users', validateQuery(querySchema), userCtrl.list);
router.get('/users/:id', userCtrl.getById);
router.post('/users', authMiddleware(), validateBody(userSchema), userCtrl.create);
router.put('/users/:id', authMiddleware(), userCtrl.update);
router.delete('/users/:id', authMiddleware(), userCtrl.remove);

router.get('/admin/users', authMiddleware(), requireRole('admin'), userCtrl.adminList);

module.exports = router;
