import React, { useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { defaultSplitForHours } from '../data/seedData';
import { useData } from '../contexts/DataContext';
import { RoomType, Subject } from '../types';

const emptySubject = (): Subject => ({
  id: '',
  code: '',
  name: '',
  theory: 1,
  practice: 2,
  credit: 2,
  hoursPerWeek: 3,
  splitPattern: [3],
  requiredRoomType: 'lab',
  level: 'ปวช.',
});

const SPLIT_PRESETS: Record<number, number[][]> = {
  1: [[1]],
  2: [[2], [1, 1]],
  3: [[3], [1, 2], [2, 1]],
  4: [[2, 2], [1, 3], [3, 1], [4]],
  5: [[2, 3], [3, 2], [1, 4], [4, 1], [2, 2, 1]],
  6: [[3, 3], [2, 2, 2], [2, 4]],
};

export function SubjectsPage() {
  const { subjects, saveSubject, deleteSubject } = useData();
  const [editing, setEditing] = useState<Subject | null>(null);
  const [splitText, setSplitText] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const openEdit = (sub: Subject) => {
    setEditing({ ...sub });
    setSplitText(sub.splitPattern.join('+'));
  };

  const handleHoursChange = (hours: number) => {
    if (!editing) return;
    const nextSplit = defaultSplitForHours(hours);
    setEditing({ ...editing, hoursPerWeek: hours, splitPattern: nextSplit });
    setSplitText(nextSplit.join('+'));
  };

  const parseSplit = (text: string): number[] =>
    text
      .split(/[+, ]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);

  const parsedSplit = parseSplit(splitText);
  const splitSum = parsedSplit.reduce((a, b) => a + b, 0);
  const splitValid = editing ? splitSum === editing.hoursPerWeek && parsedSplit.length > 0 : true;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !splitValid) return;
    setSaving(true);
    try {
      const id = editing.id || editing.code.trim() || `sub-${Date.now()}`;
      await saveSubject({
        ...editing,
        id,
        code: editing.code.trim(),
        name: editing.name.trim(),
        splitPattern: parsedSplit,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const filtered = subjects.filter(
    (s) =>
      s.code.toLowerCase().includes(search.toLowerCase()) ||
      s.name.toLowerCase().includes(search.toLowerCase()),
  );

  const roomTypeLabel: Record<RoomType, string> = {
    theory: 'ห้องทฤษฎี',
    lab: 'ห้องปฏิบัติการคอมฯ',
    enterprise: 'สถานประกอบการ',
    any: 'ห้องใดก็ได้',
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">ข้อมูลรายวิชา</h2>
          <p className="text-sm text-slate-500">
            จัดการรหัสวิชา ชั่วโมง ท.-ป.-น. ประเภทห้อง และรูปแบบการแบ่งคาบต่อสัปดาห์ (เช่น 2+3, 1+4)
          </p>
        </div>
        <button
          type="button"
          onClick={() => openEdit(emptySubject())}
          className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มรายวิชา</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ค้นหาด้วยรหัสวิชาหรือชื่อรายวิชา..."
          className="w-full max-w-sm px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs">
              <tr>
                <th className="text-left px-3 py-2.5">รหัสวิชา</th>
                <th className="text-left px-3 py-2.5">ชื่อวิชา</th>
                <th className="text-center px-3 py-2.5">ระดับ</th>
                <th className="text-center px-3 py-2.5">ท-ป-น</th>
                <th className="text-center px-3 py-2.5">ชม./สัปดาห์</th>
                <th className="text-center px-3 py-2.5">การแบ่งคาบ</th>
                <th className="text-center px-3 py-2.5">ประเภทห้อง</th>
                <th className="text-right px-3 py-2.5">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 font-mono text-xs text-slate-700">{s.code}</td>
                  <td className="px-3 py-2.5 font-medium text-slate-800">{s.name}</td>
                  <td className="px-3 py-2.5 text-center text-xs">{s.level}</td>
                  <td className="px-3 py-2.5 text-center text-xs text-slate-600">
                    {s.theory}-{s.practice}-{s.credit}
                  </td>
                  <td className="px-3 py-2.5 text-center font-semibold">{s.hoursPerWeek}</td>
                  <td className="px-3 py-2.5 text-center">
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs font-medium">
                      {s.splitPattern.join(' + ')}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center text-xs text-slate-600">
                    {roomTypeLabel[s.requiredRoomType]}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`ลบรายวิชา "${s.code} ${s.name}" ใช่หรือไม่?`)) {
                            deleteSubject(s.id);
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
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">
                {editing.id ? 'แก้ไขรายวิชา' : 'เพิ่มรายวิชาใหม่'}
              </h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">รหัสวิชา</label>
                  <input
                    type="text"
                    required
                    value={editing.code}
                    onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                    placeholder="เช่น 31901-2008"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ระดับ</label>
                  <select
                    value={editing.level}
                    onChange={(e) =>
                      setEditing({ ...editing, level: e.target.value as Subject['level'] })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="ปวช.">ปวช.</option>
                    <option value="ปวส.">ปวส.</option>
                    <option value="ทั่วไป">ทั่วไป</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อวิชา</label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ท.</label>
                  <input
                    type="number"
                    min={0}
                    value={editing.theory}
                    onChange={(e) => setEditing({ ...editing, theory: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ป.</label>
                  <input
                    type="number"
                    min={0}
                    value={editing.practice}
                    onChange={(e) => setEditing({ ...editing, practice: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">น.</label>
                  <input
                    type="number"
                    min={0}
                    value={editing.credit}
                    onChange={(e) => setEditing({ ...editing, credit: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ชม./สัปดาห์</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={editing.hoursPerWeek}
                    onChange={(e) => handleHoursChange(Number(e.target.value))}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  รูปแบบการแบ่งคาบต่อครั้ง (เช่น 2+3 หรือ 1+4)
                </label>
                <input
                  type="text"
                  value={splitText}
                  onChange={(e) => setSplitText(e.target.value)}
                  placeholder="เช่น 2+3"
                  className={`w-full px-3 py-2 border rounded-lg text-sm ${
                    splitValid ? 'border-slate-300' : 'border-rose-400 bg-rose-50'
                  }`}
                />
                {SPLIT_PRESETS[editing.hoursPerWeek] && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {SPLIT_PRESETS[editing.hoursPerWeek].map((preset) => {
                      const label = preset.join('+');
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setSplitText(label)}
                          className={`px-2.5 py-1 rounded text-xs border ${
                            splitText === label
                              ? 'bg-sky-600 text-white border-sky-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
                {!splitValid && (
                  <p className="text-xs text-rose-600 mt-1">
                    ผลรวมคาบที่แบ่ง ({splitSum}) ต้องเท่ากับ ชม./สัปดาห์ ({editing.hoursPerWeek})
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ประเภทห้องเรียนที่ต้องการ
                </label>
                <select
                  value={editing.requiredRoomType}
                  onChange={(e) =>
                    setEditing({ ...editing, requiredRoomType: e.target.value as RoomType })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="lab">ห้องปฏิบัติการคอมพิวเตอร์</option>
                  <option value="theory">ห้องเรียนทฤษฎี</option>
                  <option value="enterprise">สถานประกอบการ</option>
                  <option value="any">ห้องใดก็ได้</option>
                </select>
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
                  disabled={saving || !splitValid}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium disabled:opacity-50"
                >
                  {saving ? 'กำลังบันทึก...' : 'บันทึกรายวิชา'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
