import { Router } from 'express';
import { AttendeesController } from '../controllers/attendees.controller';
import { RegistrationsController } from '../controllers/registrations.controller';
import { PeopleController } from '../controllers/people.controller';

const router = Router();
const attendeesController = new AttendeesController();
const registrationsController = new RegistrationsController();
const peopleController = new PeopleController();

// ── Attendees (issued tickets + check-in) ────────────────────────────────────
router.get('/attendees', (req, res) => attendeesController.getAttendees(req, res));
router.get('/attendees/metrics', (req, res) => attendeesController.getCheckinMetrics(req, res));
router.get('/attendees/devices', (req, res) => attendeesController.getActiveDevices(req, res));
router.get('/attendees/locations', (req, res) => attendeesController.getLocationStats(req, res));
router.get('/attendees/:attendeeId', (req, res) => attendeesController.getAttendeeById(req, res));
router.post('/attendees/:attendeeId/checkin', (req, res) => attendeesController.manualCheckin(req, res));
router.post('/attendees/:attendeeId/undo-checkin', (req, res) => attendeesController.undoCheckin(req, res));
router.put('/devices/:deviceId/status', (req, res) => attendeesController.updateDeviceStatus(req, res));

// ── Registrations ────────────────────────────────────────────────────────────
router.get('/registrations', (req, res) => peopleController.getGlobalRegistrations(req, res));
router.get('/registrations/stats', (req, res) => peopleController.getGlobalRegistrationStats(req, res));
router.post('/registrations', (req, res) => registrationsController.createRegistration(req, res));
router.get('/registrations/:registrationId', (req, res) => registrationsController.getRegistrationById(req, res));
router.put('/registrations/:registrationId', (req, res) => registrationsController.updateRegistration(req, res));
router.delete('/registrations/:registrationId', (req, res) => registrationsController.deleteRegistration(req, res));
router.post('/registrations/:registrationId/status', (req, res) => registrationsController.updateRegistrationStatus(req, res));
router.post('/registrations/:registrationId/payment-status', (req, res) => registrationsController.updatePaymentStatus(req, res));

// ── Unified Profiles (Virtual) ───────────────────────────────────────────────
router.get('/resolve/:type/:id', (req, res) => peopleController.resolveEmail(req, res));
router.get('/profiles/:email', (req, res) => peopleController.getPersonProfile(req, res));
router.post('/profiles', (req, res) => peopleController.createPersonProfile(req, res));
router.put('/profiles/:email', (req, res) => peopleController.updatePersonProfile(req, res));

export default router;
