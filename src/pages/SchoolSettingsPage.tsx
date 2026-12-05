import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { SchoolSettings } from '../types';

export function SchoolSettingsPage() {
  const { schoolSettings, updateSchoolSettings } = useData();
  const [form, setForm] = useState<SchoolSettings>(schoolSettings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(schoolSettings);
  }, [schoolSettings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      await updateSchoolSettings(form);
      setSavedMsg('บันทึกข้อมูลสถานศึกษาเรียบร้อยแล้ว');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-800">ข้อมูลชื่อสถานศึกษาและผู้ลงนาม</h2>
        <p className="text-sm text-slate-500">
          ข้อมูลนี้ใช้แสดงบนหัวตารางสอนและช่องลงนามท้ายเอกสารเมื่อสั่งพิมพ์
        </p>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อสถานศึกษา</label>
            <input
              type="text"
              required
              value={form.schoolName}
              onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">รหัสแผนกวิชา</label>
            <input
              type="text"
              value={form.departmentCode}
              onChange={(e) => setForm({ ...form, departmentCode: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อแผนกวิชา</label>
            <input
              type="text"
              required
              value={form.departmentName}
              onChange={(e) => setForm({ ...form, departmentName: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-800">รายชื่อผู้ลงนามท้ายตารางสอน</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-600 mb-1">หัวหน้าแผนกวิชา</label>
              <input
                type="text"
                value={form.signatories.headOfDepartment}
                onChange={(e) =>
                  setForm({
                    ...form,
                    signatories: { ...form.signatories, headOfDepartment: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">หัวหน้างานพัฒนาหลักสูตรฯ</label>
              <input
                type="text"
                value={form.signatories.headOfCurriculum}
                onChange={(e) =>
                  setForm({
                    ...form,
                    signatories: { ...form.signatories, headOfCurriculum: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">รองผู้อำนวยการฝ่ายวิชาการ</label>
              <input
                type="text"
                value={form.signatories.deputyAcademic}
                onChange={(e) =>
                  setForm({
                    ...form,
                    signatories: { ...form.signatories, deputyAcademic: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">ผู้อำนวยการ</label>
              <input
                type="text"
                value={form.signatories.director}
                onChange={(e) =>
                  setForm({
                    ...form,
                    signatories: { ...form.signatories, director: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
