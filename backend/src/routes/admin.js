const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.use(authorize('admin'));

router.post('/doctors', adminController.createDoctor);
router.put('/doctors/:id', adminController.updateDoctor);
router.get('/doctors', adminController.listDoctors);
router.post('/doctors/:id/leave', adminController.addLeave);
router.delete('/leave/:leaveId', adminController.deleteLeave);
router.get('/stats', adminController.getStats);
router.get('/appointments', adminController.getAllAppointments);

module.exports = router;
