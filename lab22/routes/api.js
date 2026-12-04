const Router = require('@koa/router');
const ctrl = require('../controllers/studentController');

const router = new Router({ prefix: '/api' });

router.get('/students', ctrl.getStudents);
router.get('/students/stats', ctrl.getStats);
router.post('/students/batch', ctrl.batchCreate);
router.get('/metrics', ctrl.getMetrics);
router.get('/cache/stats', ctrl.getCacheStats);

module.exports = router;
