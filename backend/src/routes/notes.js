const express = require('express');
const router = express.Router();
const notesController = require('../controllers/notesController');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/appointments/:id/notes', authenticate, authorize('doctor'), notesController.submitNotes);
router.get('/appointments/:id/notes', authenticate, authorize('doctor'), notesController.getNotes);

module.exports = router;
