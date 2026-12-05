import React, { useState } from 'react';
import { Edit2, Plus, Trash2, Users, X } from 'lucide-react';
import { defaultSplitForHours } from '../data/seedData';
import { useData } from '../contexts/DataContext';
import { TeachingAssignment } from '../types';

export function AssignmentsPage() {
  const {
    activeSemesterId,
    assignments,
    subjects,
    teachers,
    studyGroups,
    rooms,
    saveAssignment,
    deleteAssignment,
  } = useData();

  const [editing, setEditing] = useState<TeachingAssignment | null>(null);
  const [splitText, setSplitText] = useState('');
  const [saving, setSaving] = useState(false);
  const [filterTeacher, setFilterTeacher] = useState('');

  const semAssignments = assignments.filter((a) => a.semesterId === activeSemesterId);
  const filtered = filterTeacher
    ? semAssignments.filter((a) => a.teacherId === filterTeacher)
    : semAssignments;

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const groupMap = new Map(studyGroups.map((g) => [g.id, g]));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  const openNew = () => {
    const firstSub = subjects[0];
    const hours = firstSub?.hoursPerWeek ?? 3;
    const split = firstSub?.splitPattern ?? defaultSplitForHours(hours);
    setEditing({
      id: '',
      semesterId: activeSemesterId,
      subjectId: firstSub?.id || '',
      teacherId: teachers[0]?.id || '',
      groupIds: studyGroups[0] ? [studyGroups[0].id] : [],
      isMergedGroup: false,
      hoursPerWeek: hours,
      splitPattern: split,
      preferredRoomId: '',
      note: '',
    });
    setSplitText(split.join('+'));
  };

  const openEdit = (a: TeachingAssignment) => {
    const sub = subjectMap.get(a.subjectId);
    const split = a.splitPattern ?? sub?.splitPattern ?? defaultSplitForHours(a.hoursPerWeek);
    setEditing({ ...a, groupIds: [...a.groupIds] });
    setSplitText(split.join('+'));
  };

  const toggleGroup = (gid: string) => {
    if (!editing) return;
    const exists = editing.groupIds.includes(gid);
    const next = exists ? editing.groupIds.filter((x) => x !== gid) : [...editing.groupIds, gid];
    setEditing({
      ...editing,
      groupIds: next,
      isMergedGroup: next.length > 1,
    });
  };

  const parsedSplit = splitText
    .split(/[+, ]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
  const splitSum = parsedSplit.reduce((a, b) => a + b, 0);
  const splitValid = editing ? splitSum === editing.hoursPerWeek && parsedSplit.length > 0 : true;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !splitValid || editing.groupIds.length === 0) return;
    setSaving(true);
    try {
      const id = editing.id || `asg-${Date.now()}`;
      await saveAssignment({
        ...editing,
        id,
        semesterId: editing.semesterId || activeSemesterId,
        isMergedGroup: editing.groupIds.length > 1,
        splitPattern: parsedSplit,
        preferredRoomId: editing.preferredRoomId || undefined,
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
          <h2 className="text-xl font-bold text-slate-800">การมอบหมายสอน (วิชา + ครู + กลุ่มเรียน)</h2>
          <p className="text-sm text-slate-500">
            เลือกจับคู่รายวิชา ครูผู้สอน และกลุ่มเรียน (เลือกหลายกลุ่มพร้อมกันได้สำหรับวิชาเรียนรวม)
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          disabled={!activeSemesterId}
          className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มรายการมอบหมาย</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-medium text-slate-600">กรองตามครูผู้สอน:</label>
          <select
            value={filterTeacher}
            onChange={(e) => setFilterTeacher(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
          >
            <option value="">ทั้งหมด ({semAssignments.length} รายการ)</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs">
              <tr>
                <th className="text-left px-3 py-2.5">รายวิชา</th>
                <th className="text-left px-3 py-2.5">กลุ่มเรียน</th>
                <th className="text-left px-3 py-2.5">ครูผู้สอน</th>
                <th className="text-center px-3 py-2.5">ชม. (แบ่งคาบ)</th>
                <th className="text-center px-3 py-2.5">ห้องระบุ</th>
                <th className="text-right px-3 py-2.5">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((a) => {
                const sub = subjectMap.get(a.subjectId);
                const teacher = teacherMap.get(a.teacherId);
                const room = a.preferredRoomId ? roomMap.get(a.preferredRoomId) : undefined;
                const split = a.splitPattern ?? sub?.splitPattern ?? defaultSplitForHours(a.hoursPerWeek);
                return (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-slate-800">
                        <span className="font-mono text-xs text-slate-500 mr-1.5">
                          {sub?.code ?? a.subjectId}
                        </span>
                        {sub?.name ?? '-'}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap items-center gap-1">
                        {a.isMergedGroup && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 text-[11px] font-medium">
                            <Users className="w-3 h-3" />
                            เรียนรวม
                          </span>
                        )}
                        {a.groupIds.map((gid) => (
                          <span
                            key={gid}
                            className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 text-xs font-medium"
                          >
                            {groupMap.get(gid)?.shortName ?? gid}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">{teacher?.name ?? a.teacherId}</td>
                    <td className="px-3 py-2.5 text-center text-xs">
                      <span className="font-semibold">{a.hoursPerWeek}</span>{' '}
                      <span className="text-slate-400">({split.join('+')})</span>
                    </td>
                    <td className="px-3 py-2.5 text-center text-xs text-slate-600">
                      {room ? room.code : 'อัตโนมัติ'}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(a)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('ลบรายการมอบหมายสอนนี้ใช่หรือไม่?')) {
                              deleteAssignment(a.id);
                            }
                          }}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">
                {editing.id ? 'แก้ไขการมอบหมายสอน' : 'เพิ่มการมอบหมายสอน'}
              </h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">รายวิชา</label>
                  <select
                    value={editing.subjectId}
                    onChange={(e) => {
                      const sub = subjectMap.get(e.target.value);
                      const hours = sub?.hoursPerWeek ?? editing.hoursPerWeek;
                      const split = sub?.splitPattern ?? defaultSplitForHours(hours);
                      setEditing({
                        ...editing,
                        subjectId: e.target.value,
                        hoursPerWeek: hours,
                        splitPattern: split,
                      });
                      setSplitText(split.join('+'));
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} {s.name} ({s.hoursPerWeek} ชม.)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ครูผู้สอน</label>
                  <select
                    value={editing.teacherId}
                    onChange={(e) => setEditing({ ...editing, teacherId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  กลุ่มเรียน (เลือกมากกว่า 1 กลุ่ม = เรียนรวมในเวลาและห้องเดียวกัน)
                </label>
                <div className="flex flex-wrap gap-2">
                  {studyGroups.map((g) => {
                    const selected = editing.groupIds.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleGroup(g.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          selected
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {g.shortName}
                      </button>
                    );
                  })}
                </div>
                {editing.groupIds.length === 0 && (
                  <p className="text-xs text-rose-600 mt-1">กรุณาเลือกอย่างน้อย 1 กลุ่มเรียน</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ชม./สัปดาห์</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={editing.hoursPerWeek}
                    onChange={(e) => {
                      const h = Number(e.target.value);
                      const split = defaultSplitForHours(h);
                      setEditing({ ...editing, hoursPerWeek: h, splitPattern: split });
                      setSplitText(split.join('+'));
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    แบ่งคาบ (เช่น 2+3)
                  </label>
                  <input
                    type="text"
                    value={splitText}
                    onChange={(e) => setSplitText(e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg text-sm ${
                      splitValid ? 'border-slate-300' : 'border-rose-400 bg-rose-50'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ห้องเรียนที่เจาะจง
                  </label>
                  <select
                    value={editing.preferredRoomId || ''}
                    onChange={(e) =>
                      setEditing({ ...editing, preferredRoomId: e.target.value || undefined })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">เลือกอัตโนมัติตามประเภทห้อง</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} — {r.name}
                      </option>
                    ))}
                  </select>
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
                  disabled={saving || !splitValid || editing.groupIds.length === 0}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium disabled:opacity-50"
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
