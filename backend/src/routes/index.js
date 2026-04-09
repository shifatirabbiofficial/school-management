const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');

const authCtrl       = require('../controllers/auth.controller');
const classCtrl      = require('../controllers/class.controller');
const sectionCtrl    = require('../controllers/section.controller');
const subjectCtrl    = require('../controllers/subject.controller');
const teacherCtrl    = require('../controllers/teacher.controller');
const studentCtrl    = require('../controllers/student.controller');
const attendanceCtrl = require('../controllers/attendance.controller');
const examCtrl       = require('../controllers/exam.controller');
const feeCtrl        = require('../controllers/fee.controller');
const assignCtrl     = require('../controllers/assignment.controller');
const routineCtrl    = require('../controllers/routine.controller');
const dashboardCtrl  = require('../controllers/dashboard.controller');
const notifCtrl      = require('../controllers/notification.controller');
const reportCtrl     = require('../controllers/report.controller');
const settingsCtrl    = require('../controllers/settings.controller');
const userCtrl        = require('../controllers/user.controller');
const holidayCtrl     = require('../controllers/holiday.controller');


const { authenticate, authorize, adminOnly, staffOnly } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 10,
  message: { success: false, message: 'Too many login attempts. Try again in 15 minutes.' }
});

// AUTH
const authR = express.Router();
authR.post('/login', loginLimiter, [body('email').isEmail().normalizeEmail(), body('password').notEmpty()], validate, authCtrl.login);
authR.post('/refresh', [body('refreshToken').notEmpty()], validate, authCtrl.refresh);
authR.post('/logout', authCtrl.logout);
authR.get('/me', authenticate, authCtrl.getMe);
authR.put('/change-password', authenticate, [body('currentPassword').notEmpty(), body('newPassword').isLength({ min: 4 })], validate, authCtrl.changePassword);

// CLASSES
const classR = express.Router();
classR.use(authenticate);
classR.get('/list', classCtrl.list);
classR.get('/', classCtrl.getAll);
classR.get('/:id', classCtrl.getOne);
classR.post('/', adminOnly, [body('name').trim().notEmpty()], validate, classCtrl.create);
classR.put('/:id', adminOnly, [body('name').trim().notEmpty()], validate, classCtrl.update);
classR.delete('/:id', adminOnly, classCtrl.remove);

// SECTIONS
const secR = express.Router();
secR.use(authenticate);
secR.get('/by-class/:classId', sectionCtrl.byClass);
secR.get('/', sectionCtrl.getAll);
secR.get('/:id', sectionCtrl.getOne);
secR.post('/', adminOnly, [body('class_id').isInt({ gt: 0 }), body('name').trim().notEmpty()], validate, sectionCtrl.create);
secR.put('/:id', adminOnly, [body('name').trim().notEmpty()], validate, sectionCtrl.update);
secR.delete('/:id', adminOnly, sectionCtrl.remove);

// SUBJECTS
const subR = express.Router();
subR.use(authenticate);
subR.get('/by-class/:classId', subjectCtrl.byClass);
subR.get('/', subjectCtrl.getAll);
subR.get('/:id', subjectCtrl.getOne);
subR.post('/', adminOnly, [body('class_id').isInt({ gt: 0 }), body('name').trim().notEmpty()], validate, subjectCtrl.create);
subR.put('/:id', adminOnly, [body('name').trim().notEmpty()], validate, subjectCtrl.update);
subR.delete('/:id', adminOnly, subjectCtrl.remove);
subR.post('/:id/assign-teacher', adminOnly, [body('teacher_id').isInt({ gt: 0 })], validate, subjectCtrl.assignTeacher);
subR.delete('/:id/remove-teacher/:teacherId', adminOnly, subjectCtrl.removeTeacher);

// TEACHERS
const tchR = express.Router();
tchR.use(authenticate);
tchR.get('/list', teacherCtrl.list);
tchR.get('/', teacherCtrl.getAll);
tchR.get('/:id', teacherCtrl.getOne);
tchR.post('/', adminOnly, [body('name').trim().notEmpty(), body('email').isEmail()], validate, teacherCtrl.create);
tchR.put('/:id', adminOnly, [body('name').trim().notEmpty()], validate, teacherCtrl.update);
tchR.delete('/:id', adminOnly, teacherCtrl.remove);

// STUDENTS
const stR = express.Router();
stR.use(authenticate);
stR.get('/', studentCtrl.getAll);
stR.get('/:id', studentCtrl.getOne);
stR.post('/', adminOnly, [body('name').trim().notEmpty(), body('email').isEmail()], validate, studentCtrl.create);
stR.put('/:id', staffOnly, [body('name').trim().notEmpty()], validate, studentCtrl.update);
stR.delete('/:id', adminOnly, studentCtrl.remove);
stR.post('/:id/promote', adminOnly, [body('to_class_id').isInt({gt:0})], validate, studentCtrl.promote);
stR.get('/export', staffOnly, studentCtrl.exportCSV);

// ATTENDANCE
const attR = express.Router();
attR.use(authenticate);
attR.get('/monthly', attendanceCtrl.getMonthly);
attR.get('/stats', attendanceCtrl.getStats);
attR.get('/', attendanceCtrl.getByDate);
attR.post('/bulk', staffOnly, [body('class_id').isInt({ gt: 0 }), body('date').isDate(), body('records').isArray({ min: 1 })], validate, attendanceCtrl.saveBulk);
attR.get('/student/:id/summary', attendanceCtrl.getStudentSummary);

// EXAMS
const examR = express.Router();
examR.use(authenticate);
examR.get('/', examCtrl.getAll);
examR.get('/:id', examCtrl.getOne);
examR.post('/', adminOnly, [body('name').trim().notEmpty(), body('class_id').isInt({ gt: 0 })], validate, examCtrl.create);
examR.put('/:id', adminOnly, [body('name').trim().notEmpty()], validate, examCtrl.update);
examR.delete('/:id', adminOnly, examCtrl.remove);
examR.post('/:id/marks', staffOnly, [body('marks').isArray({ min: 1 })], validate, examCtrl.saveMarks);
examR.get('/:id/marks', authenticate, examCtrl.getMarks);
examR.post('/:id/calculate-results', adminOnly, examCtrl.calculateResults);
examR.get('/:id/results', authenticate, examCtrl.getResults);
examR.get('/:id/marksheet/:studentId', authenticate, examCtrl.getMarksheet);
examR.get('/:id/subjects', authenticate, examCtrl.getExamSubjects);
examR.post('/:id/subjects', adminOnly, [body('subject_id').isInt({gt:0})], validate, examCtrl.addExamSubject);
examR.delete('/:id/subjects/:subjectId', adminOnly, examCtrl.removeExamSubject);

// FEES
const feeR = express.Router();
feeR.use(authenticate);
feeR.get('/summary', feeCtrl.getSummary);
feeR.get('/categories', feeCtrl.getCategories);
feeR.post('/categories', adminOnly, [body('name').trim().notEmpty()], validate, feeCtrl.createCategory);
feeR.get('/structures', feeCtrl.getStructures);
feeR.post('/structures', adminOnly, [body('category_id').isInt({ gt: 0 }), body('amount').isFloat({ gt: 0 }), body('academic_year').isInt()], validate, feeCtrl.createStructure);
feeR.get('/invoices', feeCtrl.getInvoices);
feeR.post('/invoices', staffOnly, [body('student_id').isInt({ gt: 0 }), body('fee_structure_id').isInt({ gt: 0 }), body('amount').isFloat({ gt: 0 }), body('due_date').isDate()], validate, feeCtrl.createInvoice);
feeR.post('/invoices/:id/pay', staffOnly, [body('amount_paid').isFloat({ gt: 0 })], validate, feeCtrl.recordPayment);
feeR.post('/invoices/:id/waive', staffOnly, feeCtrl.waiveInvoice);
feeR.delete('/invoices/:id', adminOnly, feeCtrl.deleteInvoice);
feeR.get('/invoices/student/:studentId', feeCtrl.getByStudent);
feeR.post('/mark-overdue', adminOnly, feeCtrl.markOverdue);

// ASSIGNMENTS
const asnR = express.Router();
asnR.use(authenticate);
asnR.get('/', assignCtrl.getAssignments);
asnR.post('/', staffOnly, [body('title').trim().notEmpty(), body('class_id').isInt({ gt: 0 }), body('subject_id').isInt({ gt: 0 }), body('due_date').isDate()], validate, assignCtrl.createAssignment);
asnR.put('/:id', staffOnly, [body('title').trim().notEmpty()], validate, assignCtrl.updateAssignment);
asnR.delete('/:id', staffOnly, assignCtrl.deleteAssignment);
asnR.post('/:id/submit', authorize('student'), assignCtrl.submitAssignment);
asnR.get('/:id/submissions', staffOnly, assignCtrl.getSubmissions);
asnR.put('/:id/grade/:submissionId', staffOnly, assignCtrl.gradeSubmission);

// DIARY
const diaryR = express.Router();
diaryR.use(authenticate);
diaryR.get('/', assignCtrl.getDiaryEntries);
diaryR.post('/', staffOnly, [body('title').trim().notEmpty(), body('content').trim().notEmpty(), body('class_id').isInt({ gt: 0 })], validate, assignCtrl.createDiaryEntry);
diaryR.put('/:id', staffOnly, [body('title').trim().notEmpty(), body('content').trim().notEmpty()], validate, assignCtrl.updateDiaryEntry);
diaryR.delete('/:id', staffOnly, assignCtrl.deleteDiaryEntry);

// ROUTINE
const routR = express.Router();
routR.use(authenticate);
routR.get('/', routineCtrl.getRoutine);
routR.post('/', adminOnly, [body('class_id').isInt({ gt: 0 }), body('subject_id').isInt({ gt: 0 }), body('teacher_id').isInt({ gt: 0 }), body('day_of_week').isInt({ min: 0, max: 6 }), body('period_number').isInt({ gt: 0 }), body('start_time').notEmpty(), body('end_time').notEmpty()], validate, routineCtrl.createSlot);
routR.put('/:id', adminOnly, routineCtrl.updateSlot);
routR.delete('/:id', adminOnly, routineCtrl.deleteSlot);

// USERS (admin management)
const userR = express.Router();
userR.use(authenticate);
userR.use(adminOnly);
userR.get('/', userCtrl.getAll);
userR.put('/:id/toggle-active', userCtrl.toggleActive);
userR.put('/:id/reset-password', [body('new_password').isLength({min:4})], validate, userCtrl.resetPassword);

// HOLIDAYS
const holidayR = express.Router();
holidayR.use(authenticate);
holidayR.get('/', holidayCtrl.getAll);
holidayR.post('/', adminOnly, [body('title').trim().notEmpty(), body('start_date').isDate()], validate, holidayCtrl.create);
holidayR.delete('/:id', adminOnly, holidayCtrl.remove);

// NOTIFICATIONS
const notifR = express.Router();
notifR.use(authenticate);
notifR.get('/', notifCtrl.getAll);
notifR.put('/read-all', notifCtrl.markAllRead);
notifR.put('/:id/read', notifCtrl.markRead);
notifR.post('/', adminOnly, [body('title').trim().notEmpty(), body('message').trim().notEmpty()], validate, notifCtrl.create);
notifR.delete('/:id', adminOnly, notifCtrl.remove);

// REPORTS
const reportR = express.Router();
reportR.use(authenticate);
reportR.get('/admit-card/:studentId/:examId', reportCtrl.getAdmitCard);
reportR.get('/id-card/teacher/:teacherId', reportCtrl.getTeacherIdCard);
reportR.get('/id-card/:studentId', reportCtrl.getIdCard);
reportR.get('/marksheet/:examId/:studentId', reportCtrl.getMarksheetPrint);
reportR.get('/class-result/:examId', reportCtrl.getClassResult);


// SETTINGS
const settingsR = express.Router();
settingsR.get('/public', settingsCtrl.getPublic);
settingsR.use(authenticate);
settingsR.get('/', settingsCtrl.getAll);
settingsR.put('/', adminOnly, settingsCtrl.updateAll);

// DASHBOARD
const dashR = express.Router();
dashR.use(authenticate);
dashR.get('/stats', staffOnly, dashboardCtrl.getStats);

// MOUNT
router.use('/auth',          authR);
router.use('/classes',       classR);
router.use('/sections',      secR);
router.use('/subjects',      subR);
router.use('/teachers',      tchR);
router.use('/students',      stR);
router.use('/attendance',    attR);
router.use('/exams',         examR);
router.use('/fees',          feeR);
router.use('/assignments',   asnR);
router.use('/diary',         diaryR);
router.use('/routine',       routR);
router.use('/users',         userR);
router.use('/holidays',      holidayR);
router.use('/notifications', notifR);
router.use('/reports',       reportR);
router.use('/settings',      settingsR);
router.use('/dashboard',     dashR);

router.get('/health', (_, res) => res.json({ status: 'ok', version: '2.0.0', timestamp: new Date().toISOString() }));

module.exports = router;
// This line should not be appended - file already has module.exports
