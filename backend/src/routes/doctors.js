const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', doctorController.searchDoctors);
router.get('/:id', doctorController.getDoctorProfile);
router.get('/:id/slots', doctorController.getDoctorSlots);

// Protected routes for doctor role
router.get('/my/appointments', authenticate, authorize('doctor'), doctorController.getMyAppointments);
router.put('/my/profile', authenticate, authorize('doctor'), doctorController.updateMyProfile);

module.exports = router;
