-- ============================================================
-- School Management System - Bangladesh
-- MySQL Schema (Phase 1 & 2)
-- Encoding: utf8mb4 (supports Bangla Unicode)
-- ============================================================

CREATE DATABASE IF NOT EXISTS school_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE school_management;

-- ============================================================
-- USERS TABLE (Auth for all roles)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  name_bn VARCHAR(150) DEFAULT NULL COMMENT 'Name in Bangla',
  email VARCHAR(191) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin','teacher','student','parent','staff') NOT NULL DEFAULT 'student',
  phone VARCHAR(20) DEFAULT NULL,
  address TEXT DEFAULT NULL,
  avatar VARCHAR(500) DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  refresh_token TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- CLASSES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS classes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL COMMENT 'e.g. Class 1, Class 6, SSC',
  name_bn VARCHAR(100) DEFAULT NULL,
  numeric_level TINYINT UNSIGNED DEFAULT NULL COMMENT '1-12 for ordering',
  description TEXT DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- SECTIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS sections (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  class_id INT UNSIGNED NOT NULL,
  name VARCHAR(50) NOT NULL COMMENT 'e.g. A, B, C, Science, Arts',
  name_bn VARCHAR(50) DEFAULT NULL,
  capacity SMALLINT UNSIGNED DEFAULT 40,
  room_number VARCHAR(20) DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  UNIQUE KEY uq_class_section (class_id, name),
  INDEX idx_class_id (class_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- SUBJECTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS subjects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  class_id INT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL,
  name_bn VARCHAR(150) DEFAULT NULL,
  subject_code VARCHAR(20) DEFAULT NULL,
  type ENUM('mandatory','optional','practical') DEFAULT 'mandatory',
  full_marks SMALLINT UNSIGNED DEFAULT 100,
  pass_marks SMALLINT UNSIGNED DEFAULT 33,
  credit_hours TINYINT UNSIGNED DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  INDEX idx_class_id (class_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TEACHERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS teachers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  employee_id VARCHAR(30) DEFAULT NULL UNIQUE,
  designation VARCHAR(100) DEFAULT NULL,
  designation_bn VARCHAR(100) DEFAULT NULL,
  department VARCHAR(100) DEFAULT NULL,
  qualification VARCHAR(200) DEFAULT NULL,
  experience_years TINYINT UNSIGNED DEFAULT 0,
  joining_date DATE DEFAULT NULL,
  salary DECIMAL(10,2) DEFAULT NULL,
  nid VARCHAR(20) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Teacher <-> Subject assignment (many-to-many)
CREATE TABLE IF NOT EXISTS teacher_subjects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  teacher_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  class_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED DEFAULT NULL,
  academic_year YEAR DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE SET NULL,
  UNIQUE KEY uq_teacher_subject (teacher_id, subject_id, class_id, section_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- STUDENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  student_id VARCHAR(30) DEFAULT NULL UNIQUE COMMENT 'School roll/ID number',
  roll_number VARCHAR(20) DEFAULT NULL,
  class_id INT UNSIGNED DEFAULT NULL,
  section_id INT UNSIGNED DEFAULT NULL,
  admission_date DATE DEFAULT NULL,
  date_of_birth DATE DEFAULT NULL,
  gender ENUM('male','female','other') DEFAULT NULL,
  blood_group ENUM('A+','A-','B+','B-','O+','O-','AB+','AB-') DEFAULT NULL,
  religion VARCHAR(50) DEFAULT NULL,
  nationality VARCHAR(50) DEFAULT 'Bangladeshi',
  birth_certificate_no VARCHAR(50) DEFAULT NULL,
  academic_year YEAR DEFAULT NULL,
  -- Guardian info
  father_name VARCHAR(150) DEFAULT NULL,
  father_name_bn VARCHAR(150) DEFAULT NULL,
  father_phone VARCHAR(20) DEFAULT NULL,
  father_occupation VARCHAR(100) DEFAULT NULL,
  mother_name VARCHAR(150) DEFAULT NULL,
  mother_name_bn VARCHAR(150) DEFAULT NULL,
  mother_phone VARCHAR(20) DEFAULT NULL,
  mother_occupation VARCHAR(100) DEFAULT NULL,
  guardian_name VARCHAR(150) DEFAULT NULL,
  guardian_phone VARCHAR(20) DEFAULT NULL,
  guardian_relation VARCHAR(50) DEFAULT NULL,
  local_address TEXT DEFAULT NULL,
  permanent_address TEXT DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL,
  FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE SET NULL,
  INDEX idx_class_section (class_id, section_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- AUDIT LOG TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED DEFAULT NULL,
  action VARCHAR(100) NOT NULL,
  table_name VARCHAR(60) DEFAULT NULL,
  record_id INT UNSIGNED DEFAULT NULL,
  old_values JSON DEFAULT NULL,
  new_values JSON DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  user_agent TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- PHASE 3: USER MANAGEMENT TABLES
-- ============================================================

-- Staff table
CREATE TABLE IF NOT EXISTS staff (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  employee_id VARCHAR(30) DEFAULT NULL UNIQUE,
  designation VARCHAR(100) DEFAULT NULL,
  department VARCHAR(100) DEFAULT NULL,
  joining_date DATE DEFAULT NULL,
  salary DECIMAL(10,2) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- PHASE 4: ATTENDANCE
-- ============================================================
CREATE TABLE IF NOT EXISTS attendance (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  class_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED DEFAULT NULL,
  date DATE NOT NULL,
  status ENUM('present','absent','late','excused') NOT NULL DEFAULT 'present',
  remark VARCHAR(255) DEFAULT NULL,
  taken_by INT UNSIGNED DEFAULT NULL COMMENT 'teacher user_id',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_student_date (student_id, date),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE SET NULL,
  INDEX idx_date (date),
  INDEX idx_class_date (class_id, date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- PHASE 5: EXAM & RESULT SYSTEM
-- ============================================================
CREATE TABLE IF NOT EXISTS exams (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  name_bn VARCHAR(200) DEFAULT NULL,
  class_id INT UNSIGNED NOT NULL,
  academic_year YEAR NOT NULL,
  exam_type ENUM('unit_test','half_yearly','annual','pre_test','mock','other') DEFAULT 'other',
  start_date DATE DEFAULT NULL,
  end_date DATE DEFAULT NULL,
  result_published TINYINT(1) DEFAULT 0,
  is_active TINYINT(1) DEFAULT 1,
  created_by INT UNSIGNED DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  INDEX idx_class_year (class_id, academic_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exam_subjects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  exam_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  exam_date DATE DEFAULT NULL,
  start_time TIME DEFAULT NULL,
  end_time TIME DEFAULT NULL,
  full_marks SMALLINT UNSIGNED DEFAULT 100,
  pass_marks SMALLINT UNSIGNED DEFAULT 33,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  UNIQUE KEY uq_exam_subject (exam_id, subject_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS marks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  exam_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  marks_obtained DECIMAL(6,2) DEFAULT NULL,
  grade VARCHAR(5) DEFAULT NULL,
  grade_point DECIMAL(4,2) DEFAULT NULL,
  is_absent TINYINT(1) DEFAULT 0,
  remarks VARCHAR(255) DEFAULT NULL,
  entered_by INT UNSIGNED DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_exam_student_subject (exam_id, student_id, subject_id),
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  INDEX idx_exam_student (exam_id, student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS results (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  exam_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  total_marks DECIMAL(8,2) DEFAULT 0,
  obtained_marks DECIMAL(8,2) DEFAULT 0,
  percentage DECIMAL(5,2) DEFAULT 0,
  gpa DECIMAL(4,2) DEFAULT 0,
  grade VARCHAR(10) DEFAULT NULL,
  rank_in_class INT UNSIGNED DEFAULT NULL,
  is_passed TINYINT(1) DEFAULT 0,
  remarks TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_exam_student (exam_id, student_id),
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- PHASE 6: FEES MANAGEMENT
-- ============================================================
CREATE TABLE IF NOT EXISTS fee_categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  name_bn VARCHAR(100) DEFAULT NULL,
  description TEXT DEFAULT NULL,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fee_structures (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL,
  class_id INT UNSIGNED DEFAULT NULL COMMENT 'NULL = all classes',
  amount DECIMAL(10,2) NOT NULL,
  due_day TINYINT UNSIGNED DEFAULT 10 COMMENT 'Day of month',
  academic_year YEAR NOT NULL,
  frequency ENUM('monthly','quarterly','half_yearly','yearly','one_time') DEFAULT 'monthly',
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES fee_categories(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fee_invoices (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_no VARCHAR(30) NOT NULL UNIQUE,
  student_id INT UNSIGNED NOT NULL,
  fee_structure_id INT UNSIGNED NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  discount DECIMAL(10,2) DEFAULT 0,
  fine DECIMAL(10,2) DEFAULT 0,
  net_amount DECIMAL(10,2) NOT NULL,
  due_date DATE NOT NULL,
  month_year VARCHAR(7) DEFAULT NULL COMMENT 'YYYY-MM for monthly fees',
  status ENUM('pending','paid','partial','waived','overdue') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (fee_structure_id) REFERENCES fee_structures(id),
  INDEX idx_student_status (student_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fee_payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT UNSIGNED NOT NULL,
  amount_paid DECIMAL(10,2) NOT NULL,
  payment_date DATE NOT NULL,
  payment_method ENUM('cash','bank','bkash','nagad','rocket','cheque','online') DEFAULT 'cash',
  transaction_id VARCHAR(100) DEFAULT NULL,
  received_by INT UNSIGNED DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invoice_id) REFERENCES fee_invoices(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- PHASE 7: ASSIGNMENTS & DIARY
-- ============================================================
CREATE TABLE IF NOT EXISTS assignments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(300) NOT NULL,
  title_bn VARCHAR(300) DEFAULT NULL,
  description TEXT DEFAULT NULL,
  class_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED DEFAULT NULL,
  subject_id INT UNSIGNED NOT NULL,
  teacher_id INT UNSIGNED NOT NULL,
  due_date DATE NOT NULL,
  total_marks SMALLINT UNSIGNED DEFAULT NULL,
  attachment_url VARCHAR(500) DEFAULT NULL,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id),
  FOREIGN KEY (subject_id) REFERENCES subjects(id),
  FOREIGN KEY (teacher_id) REFERENCES teachers(id),
  INDEX idx_class_due (class_id, due_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assignment_submissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  submission_text TEXT DEFAULT NULL,
  attachment_url VARCHAR(500) DEFAULT NULL,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  marks_obtained SMALLINT UNSIGNED DEFAULT NULL,
  feedback TEXT DEFAULT NULL,
  status ENUM('submitted','late','graded','returned') DEFAULT 'submitted',
  UNIQUE KEY uq_assign_student (assignment_id, student_id),
  FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS diary_entries (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  class_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED DEFAULT NULL,
  subject_id INT UNSIGNED DEFAULT NULL,
  teacher_id INT UNSIGNED NOT NULL,
  entry_date DATE NOT NULL,
  title VARCHAR(300) NOT NULL,
  content TEXT NOT NULL,
  homework TEXT DEFAULT NULL,
  is_published TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id),
  FOREIGN KEY (teacher_id) REFERENCES teachers(id),
  INDEX idx_class_date (class_id, entry_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- PHASE 8: ROUTINE
-- ============================================================
CREATE TABLE IF NOT EXISTS routines (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  class_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED DEFAULT NULL,
  subject_id INT UNSIGNED NOT NULL,
  teacher_id INT UNSIGNED NOT NULL,
  day_of_week TINYINT UNSIGNED NOT NULL COMMENT '0=Sun,1=Mon,...,5=Fri,6=Sat',
  period_number TINYINT UNSIGNED NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  room_number VARCHAR(20) DEFAULT NULL,
  academic_year YEAR NOT NULL,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id),
  FOREIGN KEY (subject_id) REFERENCES subjects(id),
  FOREIGN KEY (teacher_id) REFERENCES teachers(id),
  UNIQUE KEY uq_routine_slot (class_id, section_id, day_of_week, period_number, academic_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED DEFAULT NULL COMMENT 'NULL = broadcast',
  title VARCHAR(300) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('info','warning','success','error') DEFAULT 'info',
  is_read TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_read (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- SCHOOL SETTINGS (configurable school info)
-- ============================================================
CREATE TABLE IF NOT EXISTS school_settings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT DEFAULT NULL,
  setting_group VARCHAR(50) DEFAULT 'general',
  label VARCHAR(200) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO school_settings (setting_key, setting_value, setting_group, label) VALUES
  ('school_name',      'Dhaka Model High School',       'general', 'School Name (English)'),
  ('school_name_bn',   'ঢাকা মডেল উচ্চ বিদ্যালয়',        'general', 'School Name (Bangla)'),
  ('school_address',   'Dhaka, Bangladesh',             'general', 'Address'),
  ('school_phone',     '01700000000',                   'general', 'Phone'),
  ('school_email',     'info@school.edu.bd',            'general', 'Email'),
  ('school_eiin',      '',                              'general', 'EIIN Number'),
  ('school_logo',      '',                              'general', 'Logo URL'),
  ('academic_year',    '2025',                          'academic','Current Academic Year'),
  ('grading_system',   'bd_ssc',                        'academic','Grading System'),
  ('working_days',     '0,1,2,3,4',                    'academic','Working Days (0=Sun)');

-- ============================================================
-- PARENT ↔ STUDENT LINKAGE
-- ============================================================
CREATE TABLE IF NOT EXISTS parent_students (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  parent_user_id INT UNSIGNED NOT NULL,
  student_id     INT UNSIGNED NOT NULL,
  relation       VARCHAR(50) DEFAULT 'parent',
  is_primary     TINYINT(1) DEFAULT 1,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id)     REFERENCES students(id) ON DELETE CASCADE,
  UNIQUE KEY uq_parent_student (parent_user_id, student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- ACADEMIC CALENDAR / HOLIDAYS
-- ============================================================
CREATE TABLE IF NOT EXISTS holidays (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(200) NOT NULL,
  title_bn    VARCHAR(200) DEFAULT NULL,
  start_date  DATE NOT NULL,
  end_date    DATE DEFAULT NULL,
  type        ENUM('public','school','exam','event') DEFAULT 'public',
  academic_year YEAR NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Default Bangladesh holidays
INSERT IGNORE INTO holidays (title, title_bn, start_date, end_date, type, academic_year) VALUES
  ('Language Martyrs Day',    'শহীদ দিবস',            '2025-02-21','2025-02-21','public',2025),
  ('Independence Day',        'স্বাধীনতা দিবস',        '2025-03-26','2025-03-26','public',2025),
  ('Bengali New Year',        'পহেলা বৈশাখ',           '2025-04-14','2025-04-14','public',2025),
  ('Eid ul-Fitr',             'ঈদুল ফিতর',             '2025-03-31','2025-04-02','public',2025),
  ('Victory Day',             'বিজয় দিবস',             '2025-12-16','2025-12-16','public',2025),
  ('Summer Vacation',         'গ্রীষ্মকালীন ছুটি',      '2025-06-15','2025-06-28','school',2025),
  ('Winter Vacation',         'শীতকালীন ছুটি',         '2025-12-25','2026-01-02','school',2025);

-- ============================================================
-- STUDENT PROMOTIONS LOG
-- ============================================================
CREATE TABLE IF NOT EXISTS student_promotions (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id     INT UNSIGNED NOT NULL,
  from_class_id  INT UNSIGNED DEFAULT NULL,
  to_class_id    INT UNSIGNED DEFAULT NULL,
  from_section_id INT UNSIGNED DEFAULT NULL,
  to_section_id   INT UNSIGNED DEFAULT NULL,
  from_year      YEAR DEFAULT NULL,
  to_year        YEAR DEFAULT NULL,
  promoted_by    INT UNSIGNED DEFAULT NULL,
  remarks        TEXT DEFAULT NULL,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id)  REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (promoted_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
