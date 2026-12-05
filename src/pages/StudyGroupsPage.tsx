import React, { useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { StudyGroup } from '../types';

const emptyGroup = (): StudyGroup => ({
  id: '',
  code: '',
  name: '',
  shortName: '',
  level: 'ปวช.',
  yearLevel: 1,
  studentCount: 25,
});

export function StudyGroupsPage() {
  const { studyGroups, saveStudyGroup, deleteStudyGroup } = useData();
  const [editing, setEditing] = useState<StudyGroup | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const id = editing.id || editing.code.trim() || `grp-${Date.now()}`;
      await saveStudyGroup({
        ...editing,
        id,
        code: editing.code.trim() || id,
        name: editing.name.trim(),
        shortName: editing.shortName.trim(),
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">ข้อมูลกลุ่มเรียน</h2>
          <p className="text-sm text-slate-500">
            จัดการกลุ่มเรียนระดับ ปวช. และ ปวส. (รองรับกลุ่ม IT.2/3 และ IT.3/3)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(emptyGroup())}
          className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มกลุ่มเรียน</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs">
              <tr>
                <th className="text-left px-4 py-3">รหัสกลุ่มเรียน</th>
                <th className="text-left px-4 py-3">ชื่อกลุ่มเรียน</th>
                <th className="text-center px-4 py-3">ชื่อย่อ</th>
                <th className="text-center px-4 py-3">ระดับ / ชั้นปี</th>
                <th className="text-center px-4 py-3">จำนวนผู้เรียน</th>
                <th className="text-right px-4 py-3">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {studyGroups.map((g) => (
                <tr key={g.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-600">{g.code}</td>
                  <td className="px-4 py-2.5 font-medium text-slate-800">{g.name}</td>
                  <td className="px-4 py-2.5 text-center">
                    <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 text-xs font-semibold">
                      {g.shortName}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-center text-xs text-slate-600">
                    {g.level} ปี {g.yearLevel}
                  </td>
                  <td className="px-4 py-2.5 text-center">{g.studentCount} คน</td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing({ ...g })}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`ลบกลุ่มเรียน "${g.shortName}" ใช่หรือไม่?`)) {
                            deleteStudyGroup(g.id);
                          }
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
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">
                {editing.id ? 'แก้ไขกลุ่มเรียน' : 'เพิ่มกลุ่มเรียน'}
              </h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">รหัสกลุ่มเรียน</label>
                <input
                  type="text"
                  required
                  value={editing.code}
                  onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                  placeholder="เช่น 692190103"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อกลุ่มเรียน</label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="เช่น เทคโนโลยีสารสนเทศ 1/3"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อย่อ</label>
                  <input
                    type="text"
                    required
                    value={editing.shortName}
                    onChange={(e) => setEditing({ ...editing, shortName: e.target.value })}
                    placeholder="เช่น IT.1/3"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ระดับ</label>
                  <select
                    value={editing.level}
                    onChange={(e) =>
                      setEditing({ ...editing, level: e.target.value as StudyGroup['level'] })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="ปวช.">ปวช.</option>
                    <option value="ปวส.">ปวส.</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ชั้นปี</label>
                  <input
                    type="number"
                    min={1}
                    max={3}
                    value={editing.yearLevel}
                    onChange={(e) => setEditing({ ...editing, yearLevel: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">จำนวนผู้เรียน</label>
                  <input
                    type="number"
                    min={1}
                    value={editing.studentCount}
                    onChange={(e) => setEditing({ ...editing, studentCount: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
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
