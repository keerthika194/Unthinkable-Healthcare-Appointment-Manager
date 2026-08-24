const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.use(authorize('patient'));

router.post('/hold', appointmentController.holdSlot);
router.post('/', appointmentController.confirmBooking);
router.get('/', appointmentController.getMyAppointments);
router.get('/:id', appointmentController.getAppointmentDetail);
router.put('/:id/cancel', appointmentController.cancelAppointment);

module.exports = router;
