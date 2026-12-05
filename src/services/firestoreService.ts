import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  DEFAULT_SCHEDULING_CONFIG,
  DEFAULT_SCHOOL_SETTINGS,
  SEED_ASSIGNMENTS,
  SEED_ROOMS,
  SEED_SEMESTERS,
  SEED_STUDY_GROUPS,
  SEED_SUBJECTS,
  SEED_TEACHERS,
} from '../data/seedData';
import {
  Room,
  SchedulingConfig,
  SchoolSettings,
  Semester,
  SimpleAuthSettings,
  StudyGroup,
  Subject,
  Teacher,
  TeachingAssignment,
  TimetableDoc,
  UserProfile,
} from '../types';

export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function fetchCollection<T extends { id: string }>(name: string): Promise<T[]> {
  const snap = await getDocs(collection(db, name));
  return snap.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id } as T));
}

export async function upsertDoc<T extends { id: string }>(collectionName: string, item: T): Promise<void> {
  const { id, ...rest } = item;
  await setDoc(doc(db, collectionName, id), stripUndefined(rest));
}

export async function removeDoc(collectionName: string, id: string): Promise<void> {
  await deleteDoc(doc(db, collectionName, id));
}

export async function getSchoolSettings(): Promise<SchoolSettings> {
  const snap = await getDoc(doc(db, 'settings', 'school'));
  if (!snap.exists()) return DEFAULT_SCHOOL_SETTINGS;
  return { ...DEFAULT_SCHOOL_SETTINGS, ...(snap.data() as Partial<SchoolSettings>) };
}

export async function saveSchoolSettings(settings: SchoolSettings): Promise<void> {
  await setDoc(doc(db, 'settings', 'school'), stripUndefined(settings));
}

export async function getSchedulingConfig(): Promise<SchedulingConfig> {
  const snap = await getDoc(doc(db, 'settings', 'scheduling'));
  if (!snap.exists()) return DEFAULT_SCHEDULING_CONFIG;
  return { ...DEFAULT_SCHEDULING_CONFIG, ...(snap.data() as Partial<SchedulingConfig>) };
}

export async function saveSchedulingConfig(config: SchedulingConfig): Promise<void> {
  await setDoc(doc(db, 'settings', 'scheduling'), stripUndefined(config));
}

export async function getSimpleAuthSettings(): Promise<SimpleAuthSettings> {
  const snap = await getDoc(doc(db, 'settings', 'simpleAuth'));
  if (!snap.exists()) {
    return { adminPasscode: '1234', requireTeacherPin: false };
  }
  const data = snap.data() as Partial<SimpleAuthSettings>;
  return {
    adminPasscode: data.adminPasscode || '1234',
    requireTeacherPin: Boolean(data.requireTeacherPin),
  };
}

export async function saveSimpleAuthSettings(settings: SimpleAuthSettings): Promise<void> {
  await setDoc(doc(db, 'settings', 'simpleAuth'), stripUndefined(settings));
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  await setDoc(doc(db, 'users', profile.uid), stripUndefined(profile));
}

export async function listUserProfiles(): Promise<UserProfile[]> {
  const snap = await getDocs(collection(db, 'users'));
  return snap.docs.map((d) => d.data() as UserProfile);
}

/**
 * Seed initial Excel data into Firestore. Can run either only when empty or force-merge defaults.
 */
export async function seedExcelDataToFirestore(force = false): Promise<{ seeded: boolean }> {
  const existingTeachers = await getDocs(query(collection(db, 'teachers'), limit(1)));
  if (!force && !existingTeachers.empty) {
    return { seeded: false };
  }

  const batch = writeBatch(db);

  batch.set(doc(db, 'settings', 'school'), stripUndefined(DEFAULT_SCHOOL_SETTINGS));
  batch.set(doc(db, 'settings', 'scheduling'), stripUndefined(DEFAULT_SCHEDULING_CONFIG));

  for (const s of SEED_SEMESTERS) {
    const { id, ...rest } = s;
    batch.set(doc(db, 'semesters', id), stripUndefined(rest));
  }
  for (const t of SEED_TEACHERS) {
    const { id, ...rest } = t;
    batch.set(doc(db, 'teachers', id), stripUndefined(rest));
  }
  for (const g of SEED_STUDY_GROUPS) {
    const { id, ...rest } = g;
    batch.set(doc(db, 'studyGroups', id), stripUndefined(rest));
  }
  for (const r of SEED_ROOMS) {
    const { id, ...rest } = r;
    batch.set(doc(db, 'rooms', id), stripUndefined(rest));
  }
  for (const sub of SEED_SUBJECTS) {
    const { id, ...rest } = sub;
    batch.set(doc(db, 'subjects', id), stripUndefined(rest));
  }
  for (const asg of SEED_ASSIGNMENTS) {
    const { id, ...rest } = asg;
    batch.set(doc(db, 'assignments', id), stripUndefined(rest));
  }

  await batch.commit();
  return { seeded: true };
}

export async function loadAllDomainData(): Promise<{
  schoolSettings: SchoolSettings;
  schedulingConfig: SchedulingConfig;
  semesters: Semester[];
  teachers: Teacher[];
  subjects: Subject[];
  studyGroups: StudyGroup[];
  rooms: Room[];
  assignments: TeachingAssignment[];
  timetables: TimetableDoc[];
}> {
  const [
    schoolSettings,
    schedulingConfig,
    semesters,
    teachers,
    subjects,
    studyGroups,
    rooms,
    assignments,
    timetables,
  ] = await Promise.all([
    getSchoolSettings(),
    getSchedulingConfig(),
    fetchCollection<Semester>('semesters'),
    fetchCollection<Teacher>('teachers'),
    fetchCollection<Subject>('subjects'),
    fetchCollection<StudyGroup>('studyGroups'),
    fetchCollection<Room>('rooms'),
    fetchCollection<TeachingAssignment>('assignments'),
    fetchCollection<TimetableDoc>('timetables'),
  ]);

  return {
    schoolSettings,
    schedulingConfig,
    semesters,
    teachers,
    subjects,
    studyGroups,
    rooms,
    assignments,
    timetables,
  };
}

export function getTeacherWorkloadBounds(
  teacher: Teacher,
  config: SchedulingConfig,
): { min: number; max: number; ruleLabel: string } {
  const matchedRule = config.workloadRules.find((r) => r.id === teacher.workloadRuleId);
  const fallbackRule = config.workloadRules.find((r) =>
    teacher.isHead ? r.roleCategory === 'head' : r.roleCategory === 'normal',
  );
  const baseMin = matchedRule?.minHours ?? fallbackRule?.minHours ?? 18;
  const baseMax = matchedRule?.maxHours ?? config.defaultMaxTeacherHours ?? 50;

  return {
    min: teacher.customMinHours ?? baseMin,
    max: teacher.customMaxHours ?? baseMax,
    ruleLabel: matchedRule?.label ?? (teacher.isHead ? 'หน.งาน/หน.แผนก' : 'ครูปกติ'),
  };
}
