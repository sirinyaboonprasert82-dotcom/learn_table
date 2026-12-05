import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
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
  loadAllDomainData,
  removeDoc,
  saveSchedulingConfig,
  saveSchoolSettings,
  seedExcelDataToFirestore,
  upsertDoc,
} from '../services/firestoreService';
import {
  Room,
  SchedulingConfig,
  SchoolSettings,
  Semester,
  StudyGroup,
  Subject,
  Teacher,
  TeachingAssignment,
  TimetableDoc,
} from '../types';
import { useAuth } from './AuthContext';

interface DataContextValue {
  loading: boolean;
  error: string | null;
  schoolSettings: SchoolSettings;
  schedulingConfig: SchedulingConfig;
  semesters: Semester[];
  activeSemesterId: string;
  setActiveSemesterId: (id: string) => void;
  teachers: Teacher[];
  subjects: Subject[];
  studyGroups: StudyGroup[];
  rooms: Room[];
  assignments: TeachingAssignment[];
  timetables: TimetableDoc[];
  reloadAll: () => Promise<void>;
  runSeedExcel: (force?: boolean) => Promise<boolean>;
  updateSchoolSettings: (s: SchoolSettings) => Promise<void>;
  updateSchedulingConfig: (c: SchedulingConfig) => Promise<void>;
  saveSemester: (s: Semester) => Promise<void>;
  deleteSemester: (id: string) => Promise<void>;
  saveTeacher: (t: Teacher) => Promise<void>;
  deleteTeacher: (id: string) => Promise<void>;
  saveSubject: (s: Subject) => Promise<void>;
  deleteSubject: (id: string) => Promise<void>;
  saveStudyGroup: (g: StudyGroup) => Promise<void>;
  deleteStudyGroup: (id: string) => Promise<void>;
  saveRoom: (r: Room) => Promise<void>;
  deleteRoom: (id: string) => Promise<void>;
  saveAssignment: (a: TeachingAssignment) => Promise<void>;
  deleteAssignment: (id: string) => Promise<void>;
  saveTimetable: (t: TimetableDoc) => Promise<void>;
  deleteTimetable: (id: string) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [schedulingConfig, setSchedulingConfig] = useState<SchedulingConfig>(DEFAULT_SCHEDULING_CONFIG);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [activeSemesterId, setActiveSemesterId] = useState<string>('');
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [studyGroups, setStudyGroups] = useState<StudyGroup[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [assignments, setAssignments] = useState<TeachingAssignment[]>([]);
  const [timetables, setTimetables] = useState<TimetableDoc[]>([]);

  const reloadAll = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      let data = await loadAllDomainData();
      if (
        data.teachers.length === 0 &&
        data.subjects.length === 0 &&
        data.semesters.length === 0
      ) {
        await seedExcelDataToFirestore(false);
        data = await loadAllDomainData();
      }
      setSchoolSettings(data.schoolSettings);
      setSchedulingConfig(data.schedulingConfig);
      const sortedSemesters = [...data.semesters].sort((a, b) =>
        `${b.academicYear}-${b.term}`.localeCompare(`${a.academicYear}-${a.term}`),
      );
      setSemesters(sortedSemesters);
      setActiveSemesterId((prev) => {
        if (prev && sortedSemesters.some((s) => s.id === prev)) return prev;
        return sortedSemesters.find((s) => s.isActive)?.id || sortedSemesters[0]?.id || '';
      });
      setTeachers([...data.teachers].sort((a, b) => a.code.localeCompare(b.code)));
      setSubjects([...data.subjects].sort((a, b) => a.code.localeCompare(b.code)));
      setStudyGroups([...data.studyGroups].sort((a, b) => a.code.localeCompare(b.code)));
      setRooms([...data.rooms].sort((a, b) => a.code.localeCompare(b.code)));
      setAssignments(data.assignments);
      setTimetables(
        [...data.timetables].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      );
    } catch (err) {
      // Fallback to Excel seed data locally if Firestore is not yet enabled/reachable
      setSchoolSettings(DEFAULT_SCHOOL_SETTINGS);
      setSchedulingConfig(DEFAULT_SCHEDULING_CONFIG);
      setSemesters(SEED_SEMESTERS);
      setActiveSemesterId('sem-2-2569');
      setTeachers(SEED_TEACHERS);
      setSubjects(SEED_SUBJECTS);
      setStudyGroups(SEED_STUDY_GROUPS);
      setRooms(SEED_ROOMS);
      setAssignments(SEED_ASSIGNMENTS);
      setError(
        `ไม่สามารถเชื่อมต่อ Cloud Firestore ได้ (${
          err instanceof Error ? err.message : 'network/permission'
        }) — กำลังแสดงข้อมูลตั้งต้นจากไฟล์ Excel บนเครื่อง`,
      );
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    if (profile) {
      reloadAll();
    } else {
      setSemesters([]);
      setTeachers([]);
      setSubjects([]);
      setStudyGroups([]);
      setRooms([]);
      setAssignments([]);
      setTimetables([]);
    }
  }, [profile, reloadAll]);

  const runSeedExcel = async (force = false) => {
    const res = await seedExcelDataToFirestore(force);
    await reloadAll();
    return res.seeded;
  };

  const updateSchoolSettings = async (s: SchoolSettings) => {
    await saveSchoolSettings(s);
    setSchoolSettings(s);
  };

  const updateSchedulingConfig = async (c: SchedulingConfig) => {
    await saveSchedulingConfig(c);
    setSchedulingConfig(c);
  };

  const saveSemester = async (s: Semester) => {
    await upsertDoc('semesters', s);
    setSemesters((prev) => {
      const next = prev.some((x) => x.id === s.id) ? prev.map((x) => (x.id === s.id ? s : x)) : [...prev, s];
      return next.sort((a, b) => `${b.academicYear}-${b.term}`.localeCompare(`${a.academicYear}-${a.term}`));
    });
    if (!activeSemesterId || s.isActive) setActiveSemesterId(s.id);
  };

  const deleteSemester = async (id: string) => {
    await removeDoc('semesters', id);
    setSemesters((prev) => prev.filter((x) => x.id !== id));
  };

  const saveTeacher = async (t: Teacher) => {
    await upsertDoc('teachers', t);
    setTeachers((prev) => {
      const next = prev.some((x) => x.id === t.id) ? prev.map((x) => (x.id === t.id ? t : x)) : [...prev, t];
      return next.sort((a, b) => a.code.localeCompare(b.code));
    });
  };

  const deleteTeacher = async (id: string) => {
    await removeDoc('teachers', id);
    setTeachers((prev) => prev.filter((x) => x.id !== id));
  };

  const saveSubject = async (s: Subject) => {
    await upsertDoc('subjects', s);
    setSubjects((prev) => {
      const next = prev.some((x) => x.id === s.id) ? prev.map((x) => (x.id === s.id ? s : x)) : [...prev, s];
      return next.sort((a, b) => a.code.localeCompare(b.code));
    });
  };

  const deleteSubject = async (id: string) => {
    await removeDoc('subjects', id);
    setSubjects((prev) => prev.filter((x) => x.id !== id));
  };

  const saveStudyGroup = async (g: StudyGroup) => {
    await upsertDoc('studyGroups', g);
    setStudyGroups((prev) => {
      const next = prev.some((x) => x.id === g.id) ? prev.map((x) => (x.id === g.id ? g : x)) : [...prev, g];
      return next.sort((a, b) => a.code.localeCompare(b.code));
    });
  };

  const deleteStudyGroup = async (id: string) => {
    await removeDoc('studyGroups', id);
    setStudyGroups((prev) => prev.filter((x) => x.id !== id));
  };

  const saveRoom = async (r: Room) => {
    await upsertDoc('rooms', r);
    setRooms((prev) => {
      const next = prev.some((x) => x.id === r.id) ? prev.map((x) => (x.id === r.id ? r : x)) : [...prev, r];
      return next.sort((a, b) => a.code.localeCompare(b.code));
    });
  };

  const deleteRoom = async (id: string) => {
    await removeDoc('rooms', id);
    setRooms((prev) => prev.filter((x) => x.id !== id));
  };

  const saveAssignment = async (a: TeachingAssignment) => {
    await upsertDoc('assignments', a);
    setAssignments((prev) => (prev.some((x) => x.id === a.id) ? prev.map((x) => (x.id === a.id ? a : x)) : [...prev, a]));
  };

  const deleteAssignment = async (id: string) => {
    await removeDoc('assignments', id);
    setAssignments((prev) => prev.filter((x) => x.id !== id));
  };

  const saveTimetable = async (t: TimetableDoc) => {
    await upsertDoc('timetables', t);
    setTimetables((prev) => {
      const next = prev.some((x) => x.id === t.id) ? prev.map((x) => (x.id === t.id ? t : x)) : [...prev, t];
      return next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
  };

  const deleteTimetable = async (id: string) => {
    await removeDoc('timetables', id);
    setTimetables((prev) => prev.filter((x) => x.id !== id));
  };

  return (
    <DataContext.Provider
      value={{
        loading,
        error,
        schoolSettings,
        schedulingConfig,
        semesters,
        activeSemesterId,
        setActiveSemesterId,
        teachers,
        subjects,
        studyGroups,
        rooms,
        assignments,
        timetables,
        reloadAll,
        runSeedExcel,
        updateSchoolSettings,
        updateSchedulingConfig,
        saveSemester,
        deleteSemester,
        saveTeacher,
        deleteTeacher,
        saveSubject,
        deleteSubject,
        saveStudyGroup,
        deleteStudyGroup,
        saveRoom,
        deleteRoom,
        saveAssignment,
        deleteAssignment,
        saveTimetable,
        deleteTimetable,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
