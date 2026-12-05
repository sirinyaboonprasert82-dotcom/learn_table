import React, { useState } from 'react';
import { CheckCircle2, Edit2, Plus, Trash2, X } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Semester } from '../types';

const emptySemester = (): Semester => ({
  id: '',
  term: '1',
  academicYear: '2569',
  label: 'ภาคเรียนที่ 1/2569',
  isActive: false,
});

export function SemestersPage() {
  const { semesters, saveSemester, deleteSemester } = useData();
  const [editing, setEditing] = useState<Semester | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const id = editing.id || `sem-${editing.term}-${editing.academicYear}`;
      const label = editing.label.trim() || `ภาคเรียนที่ ${editing.term}/${editing.academicYear}`;
      await saveSemester({ ...editing, id, label });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">ข้อมูลภาคเรียน</h2>
          <p className="text-sm text-slate-500">จัดการภาคเรียนและปีการศึกษาที่ใช้จัดตารางสอน</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(emptySemester())}
          className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มภาคเรียน</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs">
            <tr>
              <th className="text-left px-4 py-3">ชื่อภาคเรียน</th>
              <th className="text-center px-4 py-3">ภาคเรียนที่</th>
              <th className="text-center px-4 py-3">ปีการศึกษา</th>
              <th className="text-center px-4 py-3">สถานะ</th>
              <th className="text-right px-4 py-3">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {semesters.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5 font-medium text-slate-800">{s.label}</td>
                <td className="px-4 py-2.5 text-center">{s.term}</td>
                <td className="px-4 py-2.5 text-center">{s.academicYear}</td>
                <td className="px-4 py-2.5 text-center">
                  {s.isActive ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      ภาคเรียนปัจจุบัน
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">-</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="inline-flex gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing({ ...s })}
                      className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`ลบ "${s.label}" ใช่หรือไม่?`)) deleteSemester(s.id);
                      }}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">
                {editing.id ? 'แก้ไขภาคเรียน' : 'เพิ่มภาคเรียน'}
              </h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ภาคเรียนที่</label>
                  <input
                    type="text"
                    required
                    value={editing.term}
                    onChange={(e) => {
                      const term = e.target.value;
                      setEditing({
                        ...editing,
                        term,
                        label: `ภาคเรียนที่ ${term}/${editing.academicYear}`,
                      });
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ปีการศึกษา</label>
                  <input
                    type="text"
                    required
                    value={editing.academicYear}
                    onChange={(e) => {
                      const academicYear = e.target.value;
                      setEditing({
                        ...editing,
                        academicYear,
                        label: `ภาคเรียนที่ ${editing.term}/${academicYear}`,
                      });
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อแสดงผล</label>
                <input
                  type="text"
                  required
                  value={editing.label}
                  onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isActive}
                  onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                />
                <span>ตั้งเป็นภาคเรียนเริ่มต้น (Active)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium"
                >
                  {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
