export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type UserRole = 'admin' | 'teacher';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  displayName: string;
  teacherId?: string;
  createdAt: string;
}

export interface SchoolSettings {
  schoolName: string;
  departmentCode: string;
  departmentName: string;
  signatories: {
    headOfDepartment: string;
    headOfCurriculum: string;
    deputyAcademic: string;
    director: string;
  };
}

export interface PeriodSlot {
  index: number;
  label: string;
  start: string;
  end: string;
}

export interface ReservedSlot {
  id: string;
  day: DayKey;
  period: number;
  label: string;
}

export interface WorkloadRule {
  id: string;
  label: string;
  roleCategory: 'normal' | 'head';
  levelScope: 'ปวช.' | 'ปวส.' | '2 ระดับ';
  minHours: number;
  maxHours: number;
  note?: string;
}

export interface SchedulingConfig {
  activeDays: DayKey[];
  periods: PeriodSlot[];
  showFlagCeremony: boolean;
  flagCeremonyTime: string;
  flagCeremonyLabel: string;
  lunchBreakEnabled: boolean;
  lunchBreakPeriodOptions: number[];
  reservedSlots: ReservedSlot[];
  defaultMaxTeacherHours: number;
  enforceTeacherWorkloadBounds: boolean;
  workloadRules: WorkloadRule[];
  softWeights: {
    teacherUnavailable: number;
    homeroom: number;
    blockSpread: number;
    minimizeGaps: number;
  };
}

export interface Semester {
  id: string;
  term: string;
  academicYear: string;
  label: string;
  isActive: boolean;
}

export interface UnavailableSlot {
  day: DayKey;
  period: number;
}

export interface HomeroomConfig {
  enabled: boolean;
  groupId: string;
  preferredDay?: DayKey;
  preferredPeriod?: number;
  duration: number;
}

export interface Teacher {
  id: string;
  code: string;
  name: string;
  education: string;
  position: string;
  isHead: boolean;
  workloadRuleId?: string;
  customMinHours?: number;
  customMaxHours?: number;
  unavailableSlots: UnavailableSlot[];
  homeroom?: HomeroomConfig;
  loginEmail?: string;
  simplePin?: string;
}

export interface SimpleAuthSettings {
  adminPasscode: string;
  requireTeacherPin: boolean;
}

export type RoomType = 'theory' | 'lab' | 'enterprise' | 'any';

export interface Subject {
  id: string;
  code: string;
  name: string;
  theory: number;
  practice: number;
  credit: number;
  hoursPerWeek: number;
  splitPattern: number[];
  requiredRoomType: RoomType;
  level: 'ปวช.' | 'ปวส.' | 'ทั่วไป';
}

export interface StudyGroup {
  id: string;
  code: string;
  name: string;
  shortName: string;
  level: 'ปวช.' | 'ปวส.';
  yearLevel: number;
  studentCount: number;
}

export interface Room {
  id: string;
  code: string;
  name: string;
  roomType: 'theory' | 'lab' | 'enterprise';
  capacity: number;
  allowMultipleClasses?: boolean;
}

export interface TeachingAssignment {
  id: string;
  semesterId: string;
  subjectId: string;
  teacherId: string;
  groupIds: string[];
  isMergedGroup: boolean;
  hoursPerWeek: number;
  splitPattern?: number[];
  preferredRoomId?: string;
  note?: string;
}

export interface TimetableSlot {
  id: string;
  kind: 'course' | 'homeroom' | 'activity';
  assignmentId?: string;
  subjectId?: string;
  subjectCode?: string;
  subjectName?: string;
  teacherId?: string;
  groupIds: string[];
  roomId?: string;
  day: DayKey;
  startPeriod: number;
  duration: number;
  locked?: boolean;
  note?: string;
}

export interface UnscheduledItem {
  assignmentId: string;
  label: string;
  duration: number;
  reason: string;
}

export interface TimetableDoc {
  id: string;
  semesterId: string;
  name: string;
  status: 'draft' | 'published';
  slots: TimetableSlot[];
  score: number;
  hardViolations: string[];
  softViolations: string[];
  unscheduled: UnscheduledItem[];
  createdAt: string;
  updatedAt: string;
}
