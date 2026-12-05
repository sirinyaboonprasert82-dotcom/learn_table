import React, { createContext, useContext, useEffect, useState } from 'react';
import { SEED_TEACHERS } from '../data/seedData';
import { fetchCollection, getSimpleAuthSettings } from '../services/firestoreService';
import { SimpleAuthSettings, Teacher, UserProfile } from '../types';

const SIMPLE_SESSION_KEY = 'learn_table_simple_user';

interface AuthContextValue {
  profile: UserProfile | null;
  loading: boolean;
  simpleAuthSettings: SimpleAuthSettings;
  teacherOptions: Teacher[];
  loginWithUsernamePassword: (username: string, password: string) => Promise<void>;
  logout: () => void;
  refreshAuthData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [simpleAuthSettings, setSimpleAuthSettings] = useState<SimpleAuthSettings>({
    adminPasscode: '1234',
    requireTeacherPin: false,
  });
  const [teacherOptions, setTeacherOptions] = useState<Teacher[]>(SEED_TEACHERS);

  const loadLoginHelpers = async () => {
    try {
      const [settings, teachers] = await Promise.all([
        getSimpleAuthSettings(),
        fetchCollection<Teacher>('teachers'),
      ]);
      setSimpleAuthSettings(settings);
      if (teachers.length > 0) {
        setTeacherOptions([...teachers].sort((a, b) => a.code.localeCompare(b.code)));
      } else {
        setTeacherOptions(SEED_TEACHERS);
      }
    } catch {
      setTeacherOptions(SEED_TEACHERS);
    }
  };

  useEffect(() => {
    const init = async () => {
      const savedRaw = localStorage.getItem(SIMPLE_SESSION_KEY);
      if (savedRaw) {
        try {
          setProfile(JSON.parse(savedRaw) as UserProfile);
        } catch {
          localStorage.removeItem(SIMPLE_SESSION_KEY);
        }
      }
      await loadLoginHelpers();
      setLoading(false);
    };
    init();
  }, []);

  const loginWithUsernamePassword = async (username: string, password: string) => {
    const uname = username.trim();
    const pwd = password.trim();

    const latestSettings = await getSimpleAuthSettings().catch(() => simpleAuthSettings);
    setSimpleAuthSettings(latestSettings);

    if (uname.toLowerCase() === 'admin') {
      if (pwd !== latestSettings.adminPasscode) {
        throw new Error('รหัสผ่าน Admin ไม่ถูกต้อง (ค่าเริ่มต้นคือ 1234)');
      }
      const adminProfile: UserProfile = {
        uid: 'admin',
        email: 'admin',
        role: 'admin',
        displayName: 'ผู้ดูแลระบบ (Admin)',
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem(SIMPLE_SESSION_KEY, JSON.stringify(adminProfile));
      setProfile(adminProfile);
      return;
    }

    let list = teacherOptions;
    try {
      const fresh = await fetchCollection<Teacher>('teachers');
      if (fresh.length > 0) {
        list = [...fresh].sort((a, b) => a.code.localeCompare(b.code));
        setTeacherOptions(list);
      }
    } catch {
      // use cached/seed list
    }

    const teacher = list.find(
      (t) => t.id === uname || t.code === uname || t.name === uname,
    );
    if (!teacher) {
      throw new Error('ไม่พบชื่อผู้ใช้หรือรหัสครูนี้ในระบบ');
    }

    const expectedPin = teacher.simplePin || teacher.code;
    if (latestSettings.requireTeacherPin && pwd !== expectedPin) {
      throw new Error(`รหัสผ่านไม่ถูกต้อง (ค่าเริ่มต้นคือรหัสครู: ${teacher.code})`);
    }
    if (!latestSettings.requireTeacherPin && pwd !== '' && pwd !== expectedPin) {
      throw new Error(`รหัสผ่านไม่ถูกต้อง (ค่าเริ่มต้นคือรหัสครู: ${teacher.code})`);
    }

    const teacherProfile: UserProfile = {
      uid: `teacher-${teacher.id}`,
      email: teacher.code,
      role: 'teacher',
      displayName: teacher.name,
      teacherId: teacher.id,
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(SIMPLE_SESSION_KEY, JSON.stringify(teacherProfile));
    setProfile(teacherProfile);
  };

  const logout = () => {
    localStorage.removeItem(SIMPLE_SESSION_KEY);
    setProfile(null);
  };

  const refreshAuthData = async () => {
    await loadLoginHelpers();
  };

  return (
    <AuthContext.Provider
      value={{
        profile,
        loading,
        simpleAuthSettings,
        teacherOptions,
        loginWithUsernamePassword,
        logout,
        refreshAuthData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
