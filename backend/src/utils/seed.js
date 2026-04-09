const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
require('dotenv').config();

const seed = async () => {
  const conn = await pool.getConnection();
  try {
    console.log('🌱 Starting seed...');
    await conn.beginTransaction();

    // ── Hash passwords ───────────────────────────────────────────
    const adminHash   = await bcrypt.hash('admin',    10);
    const teacherHash = await bcrypt.hash('teacher1', 10);
    const studentHash = await bcrypt.hash('student1', 10);

    // ── Users ────────────────────────────────────────────────────
    await conn.query(`
      INSERT IGNORE INTO users (name, name_bn, email, password, role, phone, is_active) VALUES
        ('Admin User',      'অ্যাডমিন ব্যবহারকারী', 'admin@gmail.com',    ?, 'admin',   '01700000001', 1),
        ('Rahim Uddin',     'রহিম উদ্দিন',            'teacher1@gmail.com', ?, 'teacher', '01700000002', 1),
        ('Karim Hossain',   'করিম হোসেন',             'teacher2@gmail.com', ?, 'teacher', '01700000003', 1),
        ('Ayesha Siddika',  'আয়েশা সিদ্দিকা',         'teacher3@gmail.com', ?, 'teacher', '01700000004', 1),
        ('Rahim Student',   'রহিম স্টুডেন্ট',           'student1@gmail.com', ?, 'student', '01700000005', 1),
        ('Salma Begum',     'সালমা বেগম',              'student2@gmail.com', ?, 'student', '01700000006', 1),
        ('Mizanur Rahman',  'মিজানুর রহমান',            'student3@gmail.com', ?, 'student', '01700000007', 1)
    `, [adminHash, teacherHash, teacherHash, teacherHash, studentHash, studentHash, studentHash]);

    console.log('✅ Users seeded');

    // ── Classes ──────────────────────────────────────────────────
    await conn.query(`
      INSERT IGNORE INTO classes (name, name_bn, numeric_level) VALUES
        ('Class 1',  'শ্রেণী ১',  1),
        ('Class 2',  'শ্রেণী ২',  2),
        ('Class 3',  'শ্রেণী ৩',  3),
        ('Class 4',  'শ্রেণী ৪',  4),
        ('Class 5',  'শ্রেণী ৫',  5),
        ('Class 6',  'শ্রেণী ৬',  6),
        ('Class 7',  'শ্রেণী ৭',  7),
        ('Class 8',  'শ্রেণী ৮',  8),
        ('Class 9',  'শ্রেণী ৯',  9),
        ('Class 10', 'শ্রেণী ১০', 10)
    `);

    console.log('✅ Classes seeded');

    // ── Sections ─────────────────────────────────────────────────
    // Get class IDs
    const [classes] = await conn.query('SELECT id, numeric_level FROM classes ORDER BY numeric_level');
    const classMap  = {};
    classes.forEach(c => { classMap[c.numeric_level] = c.id; });

    for (const [level, classId] of Object.entries(classMap)) {
      const sections = level <= 5
        ? [['A', 'এ'], ['B', 'বি']]
        : [['A', 'এ'], ['B', 'বি'], ['C', 'সি']];

      for (const [name, nameBn] of sections) {
        await conn.query(
          `INSERT IGNORE INTO sections (class_id, name, name_bn, capacity) VALUES (?, ?, ?, 40)`,
          [classId, name, nameBn]
        );
      }
    }

    console.log('✅ Sections seeded');

    // ── Subjects ─────────────────────────────────────────────────
    const subjectsByLevel = {
      // Primary (1-5)
      primary: [
        ['Bangla',       'বাংলা',            'BAN', 100, 33],
        ['English',      'ইংরেজি',            'ENG', 100, 33],
        ['Mathematics',  'গণিত',             'MAT', 100, 33],
        ['Science',      'বিজ্ঞান',           'SCI', 100, 33],
        ['Social Science','সমাজ বিজ্ঞান',    'SOC', 100, 33],
        ['Religion',     'ধর্ম শিক্ষা',        'REL', 100, 33],
      ],
      // Secondary (6-10)
      secondary: [
        ['Bangla 1st',   'বাংলা ১ম পত্র',    'BAN1', 100, 33],
        ['Bangla 2nd',   'বাংলা ২য় পত্র',    'BAN2', 100, 33],
        ['English 1st',  'ইংরেজি ১ম পত্র',   'ENG1', 100, 33],
        ['English 2nd',  'ইংরেজি ২য় পত্র',   'ENG2', 100, 33],
        ['Mathematics',  'গণিত',             'MAT',  100, 33],
        ['Science',      'বিজ্ঞান',           'SCI',  100, 33],
        ['Social Science','সমাজ বিজ্ঞান',    'SOC',  100, 33],
        ['Religion',     'ধর্ম শিক্ষা',        'REL',  100, 33],
        ['ICT',          'তথ্য ও যোগাযোগ প্রযুক্তি', 'ICT', 100, 33],
      ],
    };

    for (const [level, classId] of Object.entries(classMap)) {
      const lvl = parseInt(level);
      const subs = lvl <= 5 ? subjectsByLevel.primary : subjectsByLevel.secondary;
      for (const [name, nameBn, code, full, pass] of subs) {
        await conn.query(
          `INSERT IGNORE INTO subjects (class_id, name, name_bn, subject_code, full_marks, pass_marks)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [classId, name, nameBn, code, full, pass]
        );
      }
    }

    console.log('✅ Subjects seeded');

    // ── Teachers ─────────────────────────────────────────────────
    const [teacherUsers] = await conn.query(
      `SELECT id FROM users WHERE role = 'teacher' ORDER BY id`
    );

    const teacherDetails = [
      ['TCH-001', 'Assistant Teacher', 'সহকারী শিক্ষক', 'Bangla', 'B.Ed, M.A', 5, '2019-01-10'],
      ['TCH-002', 'Assistant Teacher', 'সহকারী শিক্ষক', 'Mathematics', 'B.Ed, M.Sc', 3, '2021-03-15'],
      ['TCH-003', 'Assistant Teacher', 'সহকারী শিক্ষক', 'English',    'B.Ed, M.A', 7, '2017-06-01'],
    ];

    for (let i = 0; i < teacherUsers.length; i++) {
      const [empId, desig, desigBn, dept, qual, exp, joined] = teacherDetails[i];
      await conn.query(
        `INSERT IGNORE INTO teachers
           (user_id, employee_id, designation, designation_bn, department, qualification, experience_years, joining_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [teacherUsers[i].id, empId, desig, desigBn, dept, qual, exp, joined]
      );
    }

    console.log('✅ Teachers seeded');

    // ── Students ─────────────────────────────────────────────────
    const [studentUsers] = await conn.query(
      `SELECT id FROM users WHERE role = 'student' ORDER BY id`
    );

    const class6Id   = classMap[6];
    const [secs6]    = await conn.query(
      `SELECT id FROM sections WHERE class_id = ? ORDER BY name LIMIT 2`, [class6Id]
    );

    const studentDetails = [
      ['STU-001', '01', '2009-05-15', 'male',   'A+', 'Islam',
       'Abdul Rahman',  'আব্দুল রহমান',  '01711111111', 'Business',
       'Fatema Begum',  'ফাতেমা বেগম',   '01811111111', 'Housewife'],
      ['STU-002', '02', '2010-02-20', 'female', 'B+', 'Islam',
       'Hasan Ali',     'হাসান আলী',     '01722222222', 'Service',
       'Salma Khatun',  'সালমা খাতুন',   '01822222222', 'Teacher'],
      ['STU-003', '03', '2009-11-10', 'male',   'O+', 'Hindu',
       'Sunil Das',     'সুনীল দাস',     '01733333333', 'Farmer',
       'Mina Rani',     'মীনা রানী',     '01833333333', 'Housewife'],
    ];

    for (let i = 0; i < studentUsers.length; i++) {
      const [sid, roll, dob, gender, blood, religion,
             fname, fnameBn, fphone, focc,
             mname, mnameBn, mphone, mocc] = studentDetails[i];

      const sectionId = secs6[i % secs6.length]?.id || null;

      await conn.query(
        `INSERT IGNORE INTO students
           (user_id, student_id, roll_number, class_id, section_id, admission_date,
            date_of_birth, gender, blood_group, religion, academic_year,
            father_name, father_name_bn, father_phone, father_occupation,
            mother_name, mother_name_bn, mother_phone, mother_occupation,
            local_address, permanent_address)
         VALUES (?, ?, ?, ?, ?, CURDATE(), ?, ?, ?, ?, YEAR(CURDATE()),
                 ?, ?, ?, ?, ?, ?, ?, ?,
                 'Dhaka, Bangladesh', 'Dhaka, Bangladesh')`,
        [studentUsers[i].id, sid, roll, class6Id, sectionId, dob,
         gender, blood, religion,
         fname, fnameBn, fphone, focc,
         mname, mnameBn, mphone, mocc]
      );
    }

    console.log('✅ Students seeded');

    // ── Teacher-Subject Assignments ───────────────────────────────
    const [teachers]   = await conn.query('SELECT id FROM teachers ORDER BY id');
    const [class6Subs] = await conn.query(
      `SELECT id FROM subjects WHERE class_id = ? LIMIT 9`, [class6Id]
    );

    // Assign 3 subjects per teacher across class 6
    const assignments = [
      [teachers[0]?.id, class6Subs[0]?.id, class6Id, secs6[0]?.id], // Bangla 1st
      [teachers[0]?.id, class6Subs[1]?.id, class6Id, secs6[0]?.id], // Bangla 2nd
      [teachers[1]?.id, class6Subs[4]?.id, class6Id, secs6[0]?.id], // Mathematics
      [teachers[2]?.id, class6Subs[2]?.id, class6Id, secs6[0]?.id], // English 1st
      [teachers[2]?.id, class6Subs[3]?.id, class6Id, secs6[0]?.id], // English 2nd
    ].filter(a => a[0] && a[1]);

    for (const [tid, sid, cid, secid] of assignments) {
      await conn.query(
        `INSERT IGNORE INTO teacher_subjects (teacher_id, subject_id, class_id, section_id, academic_year)
         VALUES (?, ?, ?, ?, YEAR(CURDATE()))`,
        [tid, sid, cid, secid]
      );
    }

    console.log('✅ Teacher-Subject assignments seeded');


    // ── School Settings ──────────────────────────────────────────
    await conn.query(
      "INSERT IGNORE INTO school_settings (setting_key, setting_value, setting_group, label) VALUES " +
      "('school_name','Dhaka Model High School','general','School Name (English)')," +
      "('school_name_bn','\u09A2\u09BE\u0995\u09BE \u09AE\u09A1\u09C7\u09B2 \u0989\u099A\u09CD\u099A \u09AC\u09BF\u09A6\u09CD\u09AF\u09BE\u09B2\u09AF\u09BC','general','School Name (Bangla)')," +
      "('school_address','Mirpur, Dhaka-1216, Bangladesh','general','Address')," +
      "('school_phone','01700000000','general','Phone')," +
      "('school_email','info@dhakamodelis.edu.bd','general','Email')," +
      "('school_eiin','108301','general','EIIN Number')," +
      "('academic_year','" + new Date().getFullYear() + "','academic','Current Academic Year')"
    );
    console.log('✅ School settings seeded');

    await conn.commit();
    console.log('\n🎉 Seed completed successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('   Admin:   admin@gmail.com   / admin');
    console.log('   Teacher: teacher1@gmail.com / teacher1');
    console.log('   Student: student1@gmail.com / student1');

  } catch (err) {
    await conn.rollback();
    console.error('❌ Seed failed:', err);
    throw err;
  } finally {
    conn.release();
    process.exit(0);
  }
};

seed();
