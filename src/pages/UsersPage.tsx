import React, { useEffect, useState } from 'react';
import { KeyRound, Save } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { saveSimpleAuthSettings } from '../services/firestoreService';
import { SimpleAuthSettings } from '../types';

export function UsersPage() {
  const { teachers, saveTeacher } = useData();
  const { simpleAuthSettings, refreshAuthData } = useAuth();
  const [simpleForm, setSimpleForm] = useState<SimpleAuthSettings>(simpleAuthSettings);
  const [savingSimple, setSavingSimple] = useState(false);
  const [simpleSavedMsg, setSimpleSavedMsg] = useState<string | null>(null);
  const [pinDrafts, setPinDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    setSimpleForm(simpleAuthSettings);
  }, [simpleAuthSettings]);

  const handleSaveSimple = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSimple(true);
    setSimpleSavedMsg(null);
    try {
      await saveSimpleAuthSettings(simpleForm);
      await refreshAuthData();
      setSimpleSavedMsg('บันทึกการตั้งค่ารหัสผ่านเรียบร้อยแล้ว');
    } finally {
      setSavingSimple(false);
    }
  };

  const handleSaveTeacherPin = async (teacherId: string) => {
    const teacher = teachers.find((t) => t.id === teacherId);
    if (!teacher) return;
    const nextPin = (pinDrafts[teacherId] ?? teacher.simplePin ?? teacher.code).trim();
    await saveTeacher({ ...teacher, simplePin: nextPin || teacher.code });
    await refreshAuthData();
    setSimpleSavedMsg(`อัปเดตรหัสผ่านของ ${teacher.name} เรียบร้อยแล้ว`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800">จัดการรหัสผ่านผู้ใช้งาน (Username + Password)</h2>
        <p className="text-sm text-slate-500">
          กำหนดรหัสผ่านของ Admin และรหัสผ่านรายบุคคลของครูผู้สอน (ค่าเริ่มต้นของครูคือรหัสครู 6 หลัก)
        </p>
      </div>

      {simpleSavedMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {simpleSavedMsg}
        </div>
      )}

      {/* Admin Settings */}
      <form
        onSubmit={handleSaveSimple}
        className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 max-w-2xl"
      >
        <div className="flex items-center gap-2 font-semibold text-slate-800">
          <KeyRound className="w-4 h-4 text-sky-600" />
          <span>บัญชีผู้ดูแลระบบ (Username: admin)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              รหัสผ่าน Admin (ค่าเริ่มต้น: 1234)
            </label>
            <input
              type="text"
              required
              value={simpleForm.adminPasscode}
              onChange={(e) => setSimpleForm({ ...simpleForm, adminPasscode: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer pt-4">
            <input
              type="checkbox"
              checked={simpleForm.requireTeacherPin}
              onChange={(e) =>
                setSimpleForm({ ...simpleForm, requireTeacherPin: e.target.checked })
              }
            />
            <span>บังคับให้ครูต้องกรอกรหัสผ่านทุกครั้ง</span>
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSimple}
            className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{savingSimple ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}</span>
          </button>
        </div>
      </form>

      {/* Teacher Accounts */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 font-semibold text-sm text-slate-800">
          บัญชีครูผู้สอน ({teachers.length} ท่าน)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs">
              <tr>
                <th className="text-left px-4 py-2.5">Username (รหัสครู)</th>
                <th className="text-left px-4 py-2.5">ชื่อ-สกุล</th>
                <th className="text-left px-4 py-2.5">รหัสผ่าน (Password)</th>
                <th className="text-right px-4 py-2.5">บันทึก</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teachers.map((t) => {
                const currentPin = pinDrafts[t.id] ?? t.simplePin ?? t.code;
                return (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-700">{t.code}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{t.name}</td>
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        value={currentPin}
                        onChange={(e) =>
                          setPinDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        className="px-2.5 py-1 border border-slate-300 rounded text-xs w-36 font-mono"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSaveTeacherPin(t.id)}
                        className="px-3 py-1 rounded bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-medium"
                      >
                        บันทึกรหัส
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
