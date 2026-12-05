import {
  DayKey,
  PeriodSlot,
  Room,
  SchedulingConfig,
  SchoolSettings,
  Semester,
  StudyGroup,
  Subject,
  Teacher,
  TeachingAssignment,
} from '../types';

export const DAY_META: Record<DayKey, { short: string; full: string }> = {
  mon: { short: 'จ.', full: 'วันจันทร์' },
  tue: { short: 'อ.', full: 'วันอังคาร' },
  wed: { short: 'พ.', full: 'วันพุธ' },
  thu: { short: 'พฤ.', full: 'วันพฤหัสบดี' },
  fri: { short: 'ศ.', full: 'วันศุกร์' },
  sat: { short: 'ส.', full: 'วันเสาร์' },
  sun: { short: 'อา.', full: 'วันอาทิตย์' },
};

export const ALL_DAY_KEYS: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export function buildDefaultPeriods(): PeriodSlot[] {
  const startMinutes = 8 * 60 + 30; // 08:30
  return Array.from({ length: 11 }, (_, idx) => {
    const s = startMinutes + idx * 60;
    const e = s + 60;
    const fmt = (m: number) =>
      `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    return {
      index: idx + 1,
      label: `คาบ ${idx + 1}`,
      start: fmt(s),
      end: fmt(e),
    };
  });
}

export function defaultSplitForHours(hours: number): number[] {
  if (hours <= 1) return [1];
  if (hours === 2) return [2];
  if (hours === 3) return [3];
  if (hours === 4) return [2, 2];
  if (hours === 5) return [2, 3];
  const parts: number[] = [];
  let rem = hours;
  while (rem > 0) {
    const take = rem >= 3 ? 3 : rem;
    parts.push(take);
    rem -= take;
  }
  return parts;
}

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  schoolName: 'วิทยาลัยเทคนิคระยอง',
  departmentCode: '901',
  departmentName: 'เทคโนโลยีสารสนเทศและการสื่อสาร',
  signatories: {
    headOfDepartment: 'นางสาวทัศนีย์ โชติภักดี',
    headOfCurriculum: 'นางสาวญาธิดา แสงรัตน์',
    deputyAcademic: 'นางรักชนก โคตรพันธ์',
    director: 'นายกิตติพงค์ อุตตมะเวทิน',
  },
};

export const DEFAULT_SCHEDULING_CONFIG: SchedulingConfig = {
  activeDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
  periods: buildDefaultPeriods(),
  showFlagCeremony: true,
  flagCeremonyTime: '08:00-08:30',
  flagCeremonyLabel: 'กิจกรรมหน้าเสาธง',
  lunchBreakEnabled: true,
  lunchBreakPeriodOptions: [4, 5],
  reservedSlots: [
    { id: 'wed-act-8', day: 'wed', period: 8, label: 'คาบกิจกรรม' },
    { id: 'wed-act-9', day: 'wed', period: 9, label: 'คาบกิจกรรม' },
  ],
  defaultMaxTeacherHours: 50,
  enforceTeacherWorkloadBounds: true,
  workloadRules: [
    {
      id: 'rule-normal-voc',
      label: 'ครูปกติ สอน ปวช. (1 ระดับ)',
      roleCategory: 'normal',
      levelScope: 'ปวช.',
      minHours: 18,
      maxHours: 50,
    },
    {
      id: 'rule-normal-dip',
      label: 'ครูปกติ สอน ปวส. (1 ระดับ)',
      roleCategory: 'normal',
      levelScope: 'ปวส.',
      minHours: 15,
      maxHours: 50,
    },
    {
      id: 'rule-head-voc',
      label: 'หน.งาน/หน.แผนก สอน ปวช. (1 ระดับ)',
      roleCategory: 'head',
      levelScope: 'ปวช.',
      minHours: 12,
      maxHours: 50,
    },
    {
      id: 'rule-head-dip',
      label: 'หน.งาน/หน.แผนก สอน ปวส. (1 ระดับ)',
      roleCategory: 'head',
      levelScope: 'ปวส.',
      minHours: 10,
      maxHours: 50,
    },
    {
      id: 'rule-normal-2lvl-voc',
      label: 'ครูปกติ สอน 2 ระดับ (เน้น ปวช.)',
      roleCategory: 'normal',
      levelScope: '2 ระดับ',
      minHours: 18,
      maxHours: 50,
      note: 'ตามชีต: ช. 12 + ส. 6',
    },
    {
      id: 'rule-normal-2lvl-dip',
      label: 'ครูปกติ สอน 2 ระดับ (เน้น ปวส.)',
      roleCategory: 'normal',
      levelScope: '2 ระดับ',
      minHours: 15,
      maxHours: 50,
      note: 'ตามชีต: ส. 10 + ช. 5',
    },
    {
      id: 'rule-head-2lvl-voc',
      label: 'หน.งาน/หน.แผนก สอน 2 ระดับ (เน้น ปวช.)',
      roleCategory: 'head',
      levelScope: '2 ระดับ',
      minHours: 12,
      maxHours: 50,
      note: 'ตามชีต: ช. 8 + ส. 4',
    },
    {
      id: 'rule-head-2lvl-dip',
      label: 'หน.งาน/หน.แผนก สอน 2 ระดับ (เน้น ปวส.)',
      roleCategory: 'head',
      levelScope: '2 ระดับ',
      minHours: 10,
      maxHours: 50,
      note: 'ตามชีต: ส. 7 + ช. 3',
    },
  ],
  softWeights: {
    teacherUnavailable: 100,
    homeroom: 80,
    blockSpread: 50,
    minimizeGaps: 20,
  },
};

export const SEED_SEMESTERS: Semester[] = [
  { id: 'sem-1-2569', term: '1', academicYear: '2569', label: 'ภาคเรียนที่ 1/2569', isActive: false },
  { id: 'sem-2-2569', term: '2', academicYear: '2569', label: 'ภาคเรียนที่ 2/2569', isActive: true },
];

export const SEED_TEACHERS: Teacher[] = [
  {
    id: '901001',
    code: '901001',
    name: 'นางสาวทัศนีย์ โชติภักดี',
    education: 'ศึกษาศาสตรบัณฑิต',
    position: 'หัวหน้าแผนกวิชาเทคโนโลยีสารสนเทศ',
    isHead: true,
    workloadRuleId: 'rule-head-voc',
    unavailableSlots: [],
    homeroom: { enabled: false, groupId: '692190101', duration: 1 },
  },
  {
    id: '901002',
    code: '901002',
    name: 'นายปริญญา จำเนียรพล',
    education: 'วิทยาศาสตรมหาบัณฑิต',
    position: 'หัวหน้างานศูนย์ดิจิทัลและสื่อสารองค์กร',
    isHead: true,
    workloadRuleId: 'rule-head-dip',
    unavailableSlots: [],
    homeroom: { enabled: false, groupId: '693190101', duration: 1 },
  },
  {
    id: '901003',
    code: '901003',
    name: 'นายคมสรรค์ ภูทอง',
    education: 'ครุศาสตรอุตสาหกรรมดุษฎีบัณฑิต',
    position: 'ครู',
    isHead: false,
    workloadRuleId: 'rule-normal-dip',
    unavailableSlots: [],
  },
  {
    id: '901004',
    code: '901004',
    name: 'นางสาวปิติณัช พุกอ่อน',
    education: 'วิทยาศาสตรมหาบัณฑิต',
    position: 'หัวหน้างานส่งเสริมธุรกิจและการเป็นผู้ประกอบการ',
    isHead: true,
    workloadRuleId: 'rule-head-voc',
    unavailableSlots: [],
  },
  {
    id: '901005',
    code: '901005',
    name: 'นายสันติชัย มีชอบ',
    education: 'วิทยาศาสตรบัณฑิต',
    position: 'ครู',
    isHead: false,
    workloadRuleId: 'rule-normal-dip',
    unavailableSlots: [],
  },
  {
    id: '901006',
    code: '901006',
    name: 'นายจักรกฤษณ์ ทับทิมทอง',
    education: 'วิทยาศาสตรบัณฑิต',
    position: 'ครู',
    isHead: false,
    workloadRuleId: 'rule-normal-voc',
    unavailableSlots: [],
  },
  {
    id: '901007',
    code: '901007',
    name: 'นายภูบดี แผ่ตระกูล',
    education: 'Bachelor of Education',
    position: 'ครู',
    isHead: false,
    workloadRuleId: 'rule-normal-voc',
    unavailableSlots: [],
  },
  {
    id: '901008',
    code: '901008',
    name: 'นางสาวสุภัค พุ่มจำปา',
    education: 'ครุศาสตรอุตสาหกรรมบัณฑิต',
    position: 'ครู',
    isHead: false,
    workloadRuleId: 'rule-normal-voc',
    unavailableSlots: [],
  },
  {
    id: '901009',
    code: '901009',
    name: 'นายชนาวีร์ พรเอนก',
    education: 'ครุศาสตรอุตสาหกรรมบัณฑิต',
    position: 'ครู',
    isHead: false,
    workloadRuleId: 'rule-normal-voc',
    unavailableSlots: [],
  },
  {
    id: '901010',
    code: '901010',
    name: 'นางสาวศิริอาภา ทองเพ็ง',
    education: 'ครุศาสตรอุตสาหกรรมบัณฑิต',
    position: 'ครู',
    isHead: false,
    workloadRuleId: 'rule-normal-voc',
    unavailableSlots: [],
  },
];

export const SEED_STUDY_GROUPS: StudyGroup[] = [
  { id: '692190101', code: '692190101', name: 'เทคโนโลยีสารสนเทศ 1/1', shortName: 'IT.1/1', level: 'ปวช.', yearLevel: 1, studentCount: 30 },
  { id: '692190102', code: '692190102', name: 'เทคโนโลยีสารสนเทศ 1/2', shortName: 'IT.1/2', level: 'ปวช.', yearLevel: 1, studentCount: 30 },
  { id: '682190101', code: '682190101', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/1', shortName: 'IT.2/1', level: 'ปวช.', yearLevel: 2, studentCount: 28 },
  { id: '682190102', code: '682190102', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/2', shortName: 'IT.2/2', level: 'ปวช.', yearLevel: 2, studentCount: 28 },
  { id: '682190103', code: '682190103', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/3', shortName: 'IT.2/3', level: 'ปวช.', yearLevel: 2, studentCount: 25 },
  { id: '672190101', code: '672190101', name: 'เทคโนโลยีสารสนเทศ 3/1', shortName: 'IT.3/1', level: 'ปวช.', yearLevel: 3, studentCount: 26 },
  { id: '672190102', code: '672190102', name: 'เทคโนโลยีสารสนเทศ 3/2', shortName: 'IT.3/2', level: 'ปวช.', yearLevel: 3, studentCount: 26 },
  { id: '672190103', code: '672190103', name: 'เทคโนโลยีสารสนเทศ 3/3', shortName: 'IT.3/3', level: 'ปวช.', yearLevel: 3, studentCount: 24 },
  { id: '693190101', code: '693190101', name: 'เทคโนโลยีสารสนเทศ 1/1', shortName: 'สIT.1/1', level: 'ปวส.', yearLevel: 1, studentCount: 17 },
  { id: '693190102', code: '693190102', name: 'เทคโนโลยีสารสนเทศ 1/2', shortName: 'สIT.1/2', level: 'ปวส.', yearLevel: 1, studentCount: 29 },
  { id: '683190101', code: '683190101', name: 'เทคโนโลยีสารสนเทศ 2/1', shortName: 'สIT.2/1', level: 'ปวส.', yearLevel: 2, studentCount: 25 },
  { id: '683190102', code: '683190102', name: 'เทคโนโลยีสารสนเทศ 2/2', shortName: 'สIT.2/2', level: 'ปวส.', yearLevel: 2, studentCount: 36 },
];

export const SEED_ROOMS: Room[] = [
  { id: 'room-it1', code: 'IT1', name: 'ห้องปฏิบัติการคอมพิวเตอร์ IT1', roomType: 'lab', capacity: 45, allowMultipleClasses: false },
  { id: 'room-it2', code: 'IT2', name: 'ห้องปฏิบัติการคอมพิวเตอร์ IT2', roomType: 'lab', capacity: 45, allowMultipleClasses: false },
  { id: 'room-it3', code: 'IT3', name: 'ห้องเรียนทฤษฎี IT3', roomType: 'theory', capacity: 65, allowMultipleClasses: false },
  { id: 'room-it4', code: 'IT4', name: 'ห้องปฏิบัติการคอมพิวเตอร์ IT4', roomType: 'lab', capacity: 45, allowMultipleClasses: false },
  { id: 'room-it5', code: 'IT5', name: 'ห้องปฏิบัติการคอมพิวเตอร์ IT5', roomType: 'lab', capacity: 45, allowMultipleClasses: false },
  { id: 'room-enterprise', code: 'สถานประกอบการ', name: 'สถานประกอบการ (ทวิภาคี)', roomType: 'enterprise', capacity: 100, allowMultipleClasses: true },
];

export const SEED_SUBJECTS: Subject[] = [
  // ปวช. 1
  { id: '20001-1004', code: '20001-1004', name: 'กฎหมายแรงงาน', theory: 1, practice: 0, credit: 1, hoursPerWeek: 1, splitPattern: [1], requiredRoomType: 'theory', level: 'ปวช.' },
  { id: '21900-1001', code: '21900-1001', name: 'การเขียนโปรแกรมคอมพิวเตอร์', theory: 1, practice: 2, credit: 2, hoursPerWeek: 3, splitPattern: [3], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21900-1004', code: '21900-1004', name: 'หลักการวิเคราะห์และออกแบบระบบเชิงวัตถุ', theory: 1, practice: 2, credit: 2, hoursPerWeek: 3, splitPattern: [3], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21901-2008', code: '21901-2008', name: 'การออกแบบส่วนติดต่อผู้ใช้', theory: 1, practice: 2, credit: 2, hoursPerWeek: 3, splitPattern: [3], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21901-2001', code: '21901-2001', name: 'ภาษาสอบถามข้อมูลเชิงโครงสร้างเบื้องต้น', theory: 1, practice: 2, credit: 2, hoursPerWeek: 3, splitPattern: [3], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21901-2004', code: '21901-2004', name: 'การซ่อมและบำรุงรักษาคอมพิวเตอร์', theory: 1, practice: 3, credit: 2, hoursPerWeek: 4, splitPattern: [2, 2], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21901-2010', code: '21901-2010', name: 'การสร้างภาพเคลื่อนไหวเบื้องต้น', theory: 1, practice: 4, credit: 3, hoursPerWeek: 5, splitPattern: [2, 3], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21910-2005', code: '21910-2005', name: 'โปรแกรมตารางคำนวณ', theory: 1, practice: 2, credit: 2, hoursPerWeek: 3, splitPattern: [3], requiredRoomType: 'lab', level: 'ปวช.' },

  // ปวช. 2
  { id: '20001-1001', code: '20001-1001', name: 'สุขภาพความปลอดภัยและสิ่งแวดล้อม', theory: 1, practice: 2, credit: 2, hoursPerWeek: 3, splitPattern: [3], requiredRoomType: 'theory', level: 'ปวช.' },
  { id: '20001-1002', code: '20001-1002', name: 'การพัฒนาอย่างยั่งยืน', theory: 1, practice: 2, credit: 2, hoursPerWeek: 3, splitPattern: [3], requiredRoomType: 'theory', level: 'ปวช.' },
  { id: '20001-1003', code: '20001-1003', name: 'ธุรกิจเบื้องต้น', theory: 1, practice: 2, credit: 2, hoursPerWeek: 3, splitPattern: [3], requiredRoomType: 'theory', level: 'ปวช.' },
  { id: '21901-2007', code: '21901-2007', name: 'เทคโนโลยีระบบสมองกลฝังตัวและไอโอที', theory: 1, practice: 2, credit: 2, hoursPerWeek: 3, splitPattern: [3], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21901-2015', code: '21901-2015', name: 'การติดตั้งระบบเครือข่ายคอมพิวเตอร์เบื้องต้น', theory: 1, practice: 3, credit: 2, hoursPerWeek: 4, splitPattern: [2, 2], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21901-2017', code: '21901-2017', name: 'เทคโนโลยีการนำเข้าข้อมูลเข้าสู่ระบบคอมพิวเตอร์', theory: 1, practice: 2, credit: 2, hoursPerWeek: 3, splitPattern: [3], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21910-2021', code: '21910-2021', name: 'สื่อโมชันกราฟิก', theory: 2, practice: 2, credit: 3, hoursPerWeek: 4, splitPattern: [2, 2], requiredRoomType: 'lab', level: 'ปวช.' },

  // ปวช. 3
  { id: '21901-2019', code: '21901-2019', name: 'ปฏิบัติงานซ่อมและบำรุงรักษาคอมพิวเตอร์', theory: 0, practice: 6, credit: 2, hoursPerWeek: 2, splitPattern: [2], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21901-2020', code: '21901-2020', name: 'ปฏิบัติงานบริการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ', theory: 0, practice: 6, credit: 2, hoursPerWeek: 2, splitPattern: [2], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21901-2009', code: '21901-2009', name: 'การสร้างเกมคอมพิวเตอร์', theory: 1, practice: 4, credit: 3, hoursPerWeek: 5, splitPattern: [2, 3], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21901-2011', code: '21901-2011', name: 'การพัฒนาแอปพลิเคชันบนอุปกรณ์เคลื่อนที่', theory: 1, practice: 4, credit: 3, hoursPerWeek: 5, splitPattern: [2, 3], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21901-2012', code: '21901-2012', name: 'การพัฒนาระบบร่วมกันด้วยแพลตฟอร์ม', theory: 1, practice: 2, credit: 2, hoursPerWeek: 3, splitPattern: [3], requiredRoomType: 'lab', level: 'ปวช.' },
  { id: '21901-2021', code: '21901-2021', name: 'โครงงานด้านเทคโนโลยีสารสนเทศ', theory: 0, practice: 12, credit: 4, hoursPerWeek: 4, splitPattern: [2, 2], requiredRoomType: 'lab', level: 'ปวช.' },

  // ปวส. 1
  { id: '31901-2002', code: '31901-2002', name: 'ระบบปฏิบัติการเครื่องแม่ข่าย', theory: 1, practice: 4, credit: 3, hoursPerWeek: 5, splitPattern: [2, 3], requiredRoomType: 'lab', level: 'ปวส.' },
  { id: '21901-2005', code: '21901-2005', name: 'การพัฒนาซอฟต์แวร์ด้วยเทคโนโลยี Back-End', theory: 1, practice: 4, credit: 3, hoursPerWeek: 5, splitPattern: [2, 3], requiredRoomType: 'lab', level: 'ปวส.' },
  { id: '31901-2006', code: '31901-2006', name: 'การพัฒนาซอฟต์แวร์เชิงวัตถุ', theory: 1, practice: 4, credit: 3, hoursPerWeek: 5, splitPattern: [2, 3], requiredRoomType: 'lab', level: 'ปวส.' },
  { id: '31901-2011', code: '31901-2011', name: 'การจัดการระบบเครือข่าย', theory: 1, practice: 4, credit: 3, hoursPerWeek: 5, splitPattern: [2, 3], requiredRoomType: 'lab', level: 'ปวส.' },
  { id: '31901-2013', code: '31901-2013', name: 'การพัฒนาไฮบริดแอพพลิเคชั่น', theory: 1, practice: 4, credit: 3, hoursPerWeek: 5, splitPattern: [2, 3], requiredRoomType: 'lab', level: 'ปวส.' },
  { id: '31901-2008', code: '31901-2008', name: 'การพัฒนาซอฟต์แวร์รูปแบบเดฟออฟส์ (DevOps)', theory: 1, practice: 4, credit: 3, hoursPerWeek: 5, splitPattern: [2, 3], requiredRoomType: 'lab', level: 'ปวส.' },
  { id: '31906-2014', code: '31906-2014', name: 'การสร้างสรรค์งานศิลปะด้วยเจเนอเรทีฟเอไอ', theory: 1, practice: 4, credit: 3, hoursPerWeek: 5, splitPattern: [2, 3], requiredRoomType: 'lab', level: 'ปวส.' },
  { id: '31900-0003', code: '31900-0003', name: 'ระบบฐานข้อมูลและการประยุกต์', theory: 1, practice: 4, credit: 3, hoursPerWeek: 5, splitPattern: [2, 3], requiredRoomType: 'lab', level: 'ปวส.' },
  { id: '31900-0004', code: '31900-0004', name: 'ระบบเครือข่ายคอมพิวเตอร์', theory: 1, practice: 4, credit: 3, hoursPerWeek: 5, splitPattern: [2, 3], requiredRoomType: 'lab', level: 'ปวส.' },

  // ปวส. 2
  { id: '31900-1003', code: '31900-1003', name: 'การสร้างสื่อดิจิทัล', theory: 1, practice: 4, credit: 3, hoursPerWeek: 2, splitPattern: [2], requiredRoomType: 'enterprise', level: 'ปวส.' },
  { id: '31901-2003', code: '31901-2003', name: 'การวิเคราะห์และออกแบบระบบเชิงวัตถุ', theory: 1, practice: 4, credit: 3, hoursPerWeek: 2, splitPattern: [2], requiredRoomType: 'enterprise', level: 'ปวส.' },
  { id: '31901-2012', code: '31901-2012', name: 'การวิเคราะห์และนำเสนอข้อมูล', theory: 1, practice: 4, credit: 3, hoursPerWeek: 2, splitPattern: [2], requiredRoomType: 'enterprise', level: 'ปวส.' },
  { id: '31901-2017', code: '31901-2017', name: 'โครงงานด้านเทคโนโลยีสารสนเทศ 2', theory: 0, practice: 6, credit: 2, hoursPerWeek: 2, splitPattern: [2], requiredRoomType: 'enterprise', level: 'ปวส.' },
];

export const SEED_ASSIGNMENTS: TeachingAssignment[] = [
  // ปวช. 1 (IT.1/1 + IT.1/2 เรียนรวม)
  { id: 'asg-v1-1', semesterId: 'sem-2-2569', subjectId: '20001-1004', teacherId: '901001', groupIds: ['692190101', '692190102'], isMergedGroup: true, hoursPerWeek: 1, splitPattern: [1] },
  { id: 'asg-v1-2', semesterId: 'sem-2-2569', subjectId: '21900-1001', teacherId: '901006', groupIds: ['692190101', '692190102'], isMergedGroup: true, hoursPerWeek: 3, splitPattern: [3] },
  { id: 'asg-v1-3', semesterId: 'sem-2-2569', subjectId: '21900-1004', teacherId: '901008', groupIds: ['692190101', '692190102'], isMergedGroup: true, hoursPerWeek: 3, splitPattern: [3] },
  { id: 'asg-v1-4', semesterId: 'sem-2-2569', subjectId: '21901-2008', teacherId: '901008', groupIds: ['692190101', '692190102'], isMergedGroup: true, hoursPerWeek: 3, splitPattern: [3] },
  { id: 'asg-v1-5', semesterId: 'sem-2-2569', subjectId: '21901-2001', teacherId: '901004', groupIds: ['692190101', '692190102'], isMergedGroup: true, hoursPerWeek: 3, splitPattern: [3] },
  { id: 'asg-v1-6', semesterId: 'sem-2-2569', subjectId: '21901-2004', teacherId: '901006', groupIds: ['692190101', '692190102'], isMergedGroup: true, hoursPerWeek: 4, splitPattern: [2, 2] },
  { id: 'asg-v1-7', semesterId: 'sem-2-2569', subjectId: '21901-2010', teacherId: '901007', groupIds: ['692190101', '692190102'], isMergedGroup: true, hoursPerWeek: 5, splitPattern: [2, 3] },
  { id: 'asg-v1-8', semesterId: 'sem-2-2569', subjectId: '21910-2005', teacherId: '901004', groupIds: ['692190101', '692190102'], isMergedGroup: true, hoursPerWeek: 3, splitPattern: [3] },

  // ปวช. 2 (IT.2/1 + IT.2/2 เรียนรวม)
  { id: 'asg-v2-1', semesterId: 'sem-2-2569', subjectId: '20001-1001', teacherId: '901006', groupIds: ['682190101', '682190102'], isMergedGroup: true, hoursPerWeek: 3, splitPattern: [3] },
  { id: 'asg-v2-2', semesterId: 'sem-2-2569', subjectId: '20001-1002', teacherId: '901001', groupIds: ['682190101', '682190102'], isMergedGroup: true, hoursPerWeek: 3, splitPattern: [3] },
  { id: 'asg-v2-3', semesterId: 'sem-2-2569', subjectId: '20001-1003', teacherId: '901004', groupIds: ['682190101', '682190102'], isMergedGroup: true, hoursPerWeek: 3, splitPattern: [3] },
  { id: 'asg-v2-4', semesterId: 'sem-2-2569', subjectId: '21901-2001', teacherId: '901004', groupIds: ['682190101', '682190102'], isMergedGroup: true, hoursPerWeek: 3, splitPattern: [3] },
  { id: 'asg-v2-5', semesterId: 'sem-2-2569', subjectId: '21901-2007', teacherId: '901009', groupIds: ['682190101', '682190102'], isMergedGroup: true, hoursPerWeek: 3, splitPattern: [3] },
  { id: 'asg-v2-6', semesterId: 'sem-2-2569', subjectId: '21901-2015', teacherId: '901006', groupIds: ['682190101', '682190102'], isMergedGroup: true, hoursPerWeek: 4, splitPattern: [2, 2] },
  { id: 'asg-v2-7', semesterId: 'sem-2-2569', subjectId: '21901-2017', teacherId: '901001', groupIds: ['682190101', '682190102'], isMergedGroup: true, hoursPerWeek: 3, splitPattern: [3] },
  { id: 'asg-v2-8', semesterId: 'sem-2-2569', subjectId: '21910-2021', teacherId: '901001', groupIds: ['682190101', '682190102'], isMergedGroup: true, hoursPerWeek: 4, splitPattern: [2, 2] },

  // ปวช. 3 (IT.3/1 + IT.3/2 เรียนรวม)
  { id: 'asg-v3-1', semesterId: 'sem-2-2569', subjectId: '21901-2019', teacherId: '901001', groupIds: ['672190101', '672190102'], isMergedGroup: true, hoursPerWeek: 2, splitPattern: [2] },
  { id: 'asg-v3-2', semesterId: 'sem-2-2569', subjectId: '21901-2020', teacherId: '901007', groupIds: ['672190101', '672190102'], isMergedGroup: true, hoursPerWeek: 2, splitPattern: [2] },
  { id: 'asg-v3-3', semesterId: 'sem-2-2569', subjectId: '20001-1004', teacherId: '901001', groupIds: ['672190101', '672190102'], isMergedGroup: true, hoursPerWeek: 1, splitPattern: [1] },
  { id: 'asg-v3-4', semesterId: 'sem-2-2569', subjectId: '21901-2009', teacherId: '901008', groupIds: ['672190101', '672190102'], isMergedGroup: true, hoursPerWeek: 5, splitPattern: [2, 3] },
  { id: 'asg-v3-5', semesterId: 'sem-2-2569', subjectId: '21901-2011', teacherId: '901009', groupIds: ['672190101', '672190102'], isMergedGroup: true, hoursPerWeek: 5, splitPattern: [2, 3] },
  { id: 'asg-v3-6', semesterId: 'sem-2-2569', subjectId: '21901-2012', teacherId: '901009', groupIds: ['672190101', '672190102'], isMergedGroup: true, hoursPerWeek: 3, splitPattern: [3] },
  { id: 'asg-v3-7', semesterId: 'sem-2-2569', subjectId: '21901-2021', teacherId: '901001', groupIds: ['672190101', '672190102'], isMergedGroup: true, hoursPerWeek: 4, splitPattern: [2, 2] },

  // ปวส. 1 (สIT.1/1, สIT.1/2 เรียนแยก)
  { id: 'asg-d1-1a', semesterId: 'sem-2-2569', subjectId: '31901-2002', teacherId: '901005', groupIds: ['693190101'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3] },
  { id: 'asg-d1-1b', semesterId: 'sem-2-2569', subjectId: '31901-2002', teacherId: '901005', groupIds: ['693190102'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3] },
  { id: 'asg-d1-2a', semesterId: 'sem-2-2569', subjectId: '21901-2005', teacherId: '901002', groupIds: ['693190101'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3], preferredRoomId: 'room-it4' },
  { id: 'asg-d1-2b', semesterId: 'sem-2-2569', subjectId: '21901-2005', teacherId: '901002', groupIds: ['693190102'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3], preferredRoomId: 'room-it5' },
  { id: 'asg-d1-3a', semesterId: 'sem-2-2569', subjectId: '31901-2006', teacherId: '901003', groupIds: ['693190101'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3] },
  { id: 'asg-d1-3b', semesterId: 'sem-2-2569', subjectId: '31901-2006', teacherId: '901003', groupIds: ['693190102'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3] },
  { id: 'asg-d1-4a', semesterId: 'sem-2-2569', subjectId: '31901-2011', teacherId: '901003', groupIds: ['693190101'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3] },
  { id: 'asg-d1-4b', semesterId: 'sem-2-2569', subjectId: '31901-2011', teacherId: '901003', groupIds: ['693190102'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3] },
  { id: 'asg-d1-5a', semesterId: 'sem-2-2569', subjectId: '31901-2013', teacherId: '901005', groupIds: ['693190101'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3] },
  { id: 'asg-d1-5b', semesterId: 'sem-2-2569', subjectId: '31901-2013', teacherId: '901005', groupIds: ['693190102'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3] },
  { id: 'asg-d1-6a', semesterId: 'sem-2-2569', subjectId: '31901-2008', teacherId: '901002', groupIds: ['693190101'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3], preferredRoomId: 'room-it4' },
  { id: 'asg-d1-6b', semesterId: 'sem-2-2569', subjectId: '31901-2008', teacherId: '901002', groupIds: ['693190102'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3], preferredRoomId: 'room-it5' },
  { id: 'asg-d1-7a', semesterId: 'sem-2-2569', subjectId: '31906-2014', teacherId: '901002', groupIds: ['693190101'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3], preferredRoomId: 'room-it4' },
  { id: 'asg-d1-7b', semesterId: 'sem-2-2569', subjectId: '31906-2014', teacherId: '901002', groupIds: ['693190102'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3], preferredRoomId: 'room-it5' },
  { id: 'asg-d1-8', semesterId: 'sem-2-2569', subjectId: '31900-0003', teacherId: '901003', groupIds: ['693190101'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3] },
  { id: 'asg-d1-9', semesterId: 'sem-2-2569', subjectId: '31900-0004', teacherId: '901005', groupIds: ['693190101'], isMergedGroup: false, hoursPerWeek: 5, splitPattern: [2, 3] },

  // ปวส. 2 (สIT.2/1, สIT.2/2 เรียนแยก - สถานประกอบการ)
  { id: 'asg-d2-1a', semesterId: 'sem-2-2569', subjectId: '31900-1003', teacherId: '901005', groupIds: ['683190101'], isMergedGroup: false, hoursPerWeek: 2, splitPattern: [2], preferredRoomId: 'room-enterprise' },
  { id: 'asg-d2-1b', semesterId: 'sem-2-2569', subjectId: '31900-1003', teacherId: '901005', groupIds: ['683190102'], isMergedGroup: false, hoursPerWeek: 2, splitPattern: [2], preferredRoomId: 'room-enterprise' },
  { id: 'asg-d2-2a', semesterId: 'sem-2-2569', subjectId: '31901-2003', teacherId: '901003', groupIds: ['683190101'], isMergedGroup: false, hoursPerWeek: 2, splitPattern: [2], preferredRoomId: 'room-enterprise' },
  { id: 'asg-d2-2b', semesterId: 'sem-2-2569', subjectId: '31901-2003', teacherId: '901003', groupIds: ['683190102'], isMergedGroup: false, hoursPerWeek: 2, splitPattern: [2], preferredRoomId: 'room-enterprise' },
  { id: 'asg-d2-3a', semesterId: 'sem-2-2569', subjectId: '31901-2008', teacherId: '901002', groupIds: ['683190101'], isMergedGroup: false, hoursPerWeek: 2, splitPattern: [2], preferredRoomId: 'room-enterprise' },
  { id: 'asg-d2-3b', semesterId: 'sem-2-2569', subjectId: '31901-2008', teacherId: '901002', groupIds: ['683190102'], isMergedGroup: false, hoursPerWeek: 2, splitPattern: [2], preferredRoomId: 'room-enterprise' },
  { id: 'asg-d2-4a', semesterId: 'sem-2-2569', subjectId: '31901-2012', teacherId: '901005', groupIds: ['683190101'], isMergedGroup: false, hoursPerWeek: 2, splitPattern: [2], preferredRoomId: 'room-enterprise' },
  { id: 'asg-d2-4b', semesterId: 'sem-2-2569', subjectId: '31901-2012', teacherId: '901005', groupIds: ['683190102'], isMergedGroup: false, hoursPerWeek: 2, splitPattern: [2], preferredRoomId: 'room-enterprise' },
  { id: 'asg-d2-5', semesterId: 'sem-2-2569', subjectId: '31901-2017', teacherId: '901003', groupIds: ['683190101'], isMergedGroup: false, hoursPerWeek: 2, splitPattern: [2], preferredRoomId: 'room-enterprise' },
  { id: 'asg-d2-6', semesterId: 'sem-2-2569', subjectId: '31901-2017', teacherId: '901005', groupIds: ['683190102'], isMergedGroup: false, hoursPerWeek: 2, splitPattern: [2], preferredRoomId: 'room-enterprise' },
];
