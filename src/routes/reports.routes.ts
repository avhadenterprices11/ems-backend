import { Router } from 'express';
import { ReportsController } from '../controllers/reports.controller';

const router = Router();
const reportsController = new ReportsController();

// Global or cross-event Reports APIs

router.get('/', (req, res) => reportsController.getReports(req, res));
router.get('/data-sources', (req, res) => reportsController.getDataSources(req, res));
router.get('/standard', (req, res) => reportsController.getStandardReports(req, res));
router.post('/', (req, res) => reportsController.createReport(req, res));
router.get('/:reportId', (req, res) => reportsController.getReportById(req, res));
router.put('/:reportId', (req, res) => reportsController.updateReport(req, res));
router.delete('/:reportId', (req, res) => reportsController.deleteReport(req, res));
router.post('/:reportId/run', (req, res) => reportsController.runReport(req, res));
router.get('/:reportId/export', (req, res) => reportsController.exportReportCSV(req, res));
router.get('/:reportId/runs', (req, res) => reportsController.getReportRuns(req, res));
router.post('/standard/:standardReportId/run', (req, res) => reportsController.runStandardReport(req, res));

export default router;
