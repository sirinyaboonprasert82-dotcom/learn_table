import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { DAY_META } from '../data/seedData';
import { useData } from '../contexts/DataContext';
import { generateTimetable, validateTimetable } from '../solver/timetableSolver';
import { DayKey, TimetableDoc, TimetableSlot, UnscheduledItem } from '../types';

type ViewMode = 'group' | 'teacher' | 'room';

export function TimetableEditorPage() {
  const {
    activeSemesterId,
    semesters,
    teachers,
    subjects,
    studyGroups,
    rooms,
    assignments,
    timetables,
    schedulingConfig,
    saveTimetable,
    deleteTimetable,
  } = useData();

  const semTimetables = useMemo(
    () => timetables.filter((t) => t.semesterId === activeSemesterId),
    [timetables, activeSemesterId],
  );
  const semAssignments = useMemo(
    () => assignments.filter((a) => a.semesterId === activeSemesterId),
    [assignments, activeSemesterId],
  );

  const [selectedId, setSelectedId] = useState<string>('');
  const [draft, setDraft] = useState<TimetableDoc | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('group');
  const [viewTargetId, setViewTargetId] = useState<string>('');
  const [draggingSlotId, setDraggingSlotId] = useState<string | null>(null);
  const [editingSlot, setEditingSlot] = useState<TimetableSlot | null>(null);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);
  const groupMap = useMemo(() => new Map(studyGroups.map((g) => [g.id, g])), [studyGroups]);
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);

  // Select timetable automatically when semester changes
  useEffect(() => {
    if (semTimetables.length > 0) {
      const existing = semTimetables.find((t) => t.id === selectedId) ?? semTimetables[0];
      setSelectedId(existing.id);
      setDraft(existing);
    } else {
      setSelectedId('');
      const semLabel = semesters.find((s) => s.id === activeSemesterId)?.label || 'ตารางสอน';
      const now = new Date().toISOString();
      setDraft({
        id: `tt-${activeSemesterId || 'default'}-${Date.now()}`,
        semesterId: activeSemesterId,
        name: `ตารางสอน ${semLabel}`,
        status: 'draft',
        slots: [],
        score: 1000,
        hardViolations: [],
        softViolations: [],
        unscheduled: [],
        createdAt: now,
        updatedAt: now,
      });
    }
  }, [activeSemesterId, semTimetables, semesters, selectedId]);

  // Default view target
  useEffect(() => {
    if (viewMode === 'group' && !studyGroups.some((g) => g.id === viewTargetId)) {
      setViewTargetId(studyGroups[0]?.id || '');
    } else if (viewMode === 'teacher' && !teachers.some((t) => t.id === viewTargetId)) {
      setViewTargetId(teachers[0]?.id || '');
    } else if (viewMode === 'room' && !rooms.some((r) => r.id === viewTargetId)) {
      setViewTargetId(rooms[0]?.id || '');
    }
  }, [viewMode, viewTargetId, studyGroups, teachers, rooms]);

  const revalidate = (slots: TimetableSlot[], unscheduled: UnscheduledItem[] = []): TimetableDoc | null => {
    if (!draft) return null;
    const v = validateTimetable(slots, {
      config: schedulingConfig,
      teachers,
      subjects,
      studyGroups,
      rooms,
      assignments: semAssignments,
    });
    return {
      ...draft,
      slots,
      score: v.score,
      hardViolations: v.hardViolations,
      softViolations: v.softViolations,
      unscheduled,
      updatedAt: new Date().toISOString(),
    };
  };

  const handleAutoGenerate = () => {
    if (!draft) return;
    setGenerating(true);
    setStatusMsg(null);
    setTimeout(() => {
      const lockedSlots = draft.slots.filter((s) => s.locked);
      const res = generateTimetable({
        config: schedulingConfig,
        teachers,
        subjects,
        studyGroups,
        rooms,
        assignments: semAssignments,
        lockedSlots,
      });
      setDraft({
        ...draft,
        slots: res.slots,
        score: res.score,
        hardViolations: res.hardViolations,
        softViolations: res.softViolations,
        unscheduled: res.unscheduled,
        updatedAt: new Date().toISOString(),
      });
      setStatusMsg(
        `จัดตารางอัตโนมัติเสร็จสิ้น: ลงตารางได้ ${res.slots.length} คาบเรียน, Hard Violations = ${res.hardViolations.length}, Soft Notices = ${res.softViolations.length}`,
      );
      setGenerating(false);
    }, 30);
  };

  const handleSave = async (statusOverride?: 'draft' | 'published') => {
    if (!draft) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const toSave: TimetableDoc = {
        ...draft,
        status: statusOverride ?? draft.status,
        semesterId: activeSemesterId,
        updatedAt: new Date().toISOString(),
      };
      await saveTimetable(toSave);
      setSelectedId(toSave.id);
      setDraft(toSave);
      setStatusMsg(
        toSave.status === 'published'
          ? 'บันทึกและเผยแพร่ตารางสอนเรียบร้อยแล้ว (ครูผู้สอนสามารถดูตารางได้ทันที)'
          : 'บันทึกฉบับร่างตารางสอนลง Firebase เรียบร้อยแล้ว',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCreateNew = () => {
    const semLabel = semesters.find((s) => s.id === activeSemesterId)?.label || '';
    const now = new Date().toISOString();
    const newDoc: TimetableDoc = {
      id: `tt-${activeSemesterId}-${Date.now()}`,
      semesterId: activeSemesterId,
      name: `ตารางสอน ${semLabel} (ชุดใหม่)`,
      status: 'draft',
      slots: [],
      score: 1000,
      hardViolations: [],
      softViolations: [],
      unscheduled: [],
      createdAt: now,
      updatedAt: now,
    };
    setSelectedId(newDoc.id);
    setDraft(newDoc);
  };

  const handleDropOnCell = (day: DayKey, period: number) => {
    if (!draft || !draggingSlotId) return;
    const target = draft.slots.find((s) => s.id === draggingSlotId);
    setDraggingSlotId(null);
    if (!target) return;

    const maxPeriod = Math.max(...schedulingConfig.periods.map((p) => p.index));
    if (period + target.duration - 1 > maxPeriod) return;

    const nextSlots = draft.slots.map((s) =>
      s.id === target.id ? { ...s, day, startPeriod: period } : s,
    );
    const updated = revalidate(nextSlots, draft.unscheduled);
    if (updated) setDraft(updated);
  };

  const toggleLock = (slotId: string) => {
    if (!draft) return;
    const nextSlots = draft.slots.map((s) => (s.id === slotId ? { ...s, locked: !s.locked } : s));
    setDraft({ ...draft, slots: nextSlots });
  };

  const visibleSlots = useMemo(() => {
    if (!draft || !viewTargetId) return [];
    return draft.slots.filter((s) => {
      if (viewMode === 'group') return s.groupIds.includes(viewTargetId);
      if (viewMode === 'teacher') return s.teacherId === viewTargetId;
      return s.roomId === viewTargetId;
    });
  }, [draft, viewMode, viewTargetId]);

  if (!draft) return null;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedId}
              onChange={(e) => {
                const found = semTimetables.find((t) => t.id === e.target.value);
                if (found) {
                  setSelectedId(found.id);
                  setDraft(found);
                }
              }}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
            >
              {semTimetables.length === 0 && <option value={draft.id}>{draft.name} (ยังไม่บันทึก)</option>}
              {semTimetables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.status === 'published' ? 'เผยแพร่' : 'ร่าง'})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm w-56"
              placeholder="ชื่อชุดตารางสอน"
            />
            <button
              type="button"
              onClick={handleCreateNew}
              className="p-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
              title="สร้างตารางชุดใหม่"
            >
              <Plus className="w-4 h-4" />
            </button>
            {semTimetables.some((t) => t.id === draft.id) && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`ลบตาราง "${draft.name}" ใช่หรือไม่?`)) {
                    deleteTimetable(draft.id);
                  }
                }}
                className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                title="ลบตารางชุดนี้"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={generating || semAssignments.length === 0}
              onClick={handleAutoGenerate}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{generating ? 'กำลังจัดตาราง...' : 'จัดตารางอัตโนมัติ'}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('draft')}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>บันทึกร่าง</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('published')}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>บันทึกและเผยแพร่</span>
            </button>
          </div>
        </div>

        {/* View switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">มุมมองตาราง:</span>
            {(
              [
                { key: 'group', label: 'รายกลุ่มเรียน' },
                { key: 'teacher', label: 'รายครูผู้สอน' },
                { key: 'room', label: 'รายห้องเรียน' },
              ] as const
            ).map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setViewMode(m.key)}
                className={`px-3 py-1 rounded-lg text-xs font-medium border ${
                  viewMode === m.key
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {m.label}
              </button>
            ))}

            <select
              value={viewTargetId}
              onChange={(e) => setViewTargetId(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white min-w-[210px]"
            >
              {viewMode === 'group' &&
                studyGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.shortName} — {g.name}
                  </option>
                ))}
              {viewMode === 'teacher' &&
                teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              {viewMode === 'room' &&
                rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} — {r.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="text-xs text-slate-500">
            ลากวาง (Drag &amp; Drop) เพื่อย้ายคาบ หรือคลิกที่ช่องเพื่อแก้ไขห้อง/ล็อกคาบ
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 text-sm">
          {statusMsg}
        </div>
      )}

      {/* Interactive Timetable Grid */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[1000px]">
          <thead>
            <tr className="bg-slate-100 text-slate-700">
              <th className="border border-slate-200 px-3 py-2 w-24">วัน / คาบ</th>
              {schedulingConfig.showFlagCeremony && (
                <th className="border border-slate-200 px-2 py-2 w-14 text-center">
                  <div>08:00</div>
                  <div className="text-[10px] font-normal">หน้าเสาธง</div>
                </th>
              )}
              {schedulingConfig.periods.map((p) => (
                <th key={p.index} className="border border-slate-200 px-2 py-2 text-center">
                  <div className="font-bold">คาบ {p.index}</div>
                  <div className="text-[10px] font-normal text-slate-500">
                    {p.start}–{p.end}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {schedulingConfig.activeDays.map((day, dayIdx) => {
              const cells: React.ReactNode[] = [];
              let pIdx = 0;
              const periods = schedulingConfig.periods;
              while (pIdx < periods.length) {
                const p = periods[pIdx];
                const reserved = schedulingConfig.reservedSlots.find(
                  (r) => r.day === day && r.period === p.index,
                );
                const slot = visibleSlots.find((s) => s.day === day && s.startPeriod === p.index);

                if (slot) {
                  const teacher = slot.teacherId ? teacherMap.get(slot.teacherId) : undefined;
                  const room = slot.roomId ? roomMap.get(slot.roomId) : undefined;
                  const groupsLabel = slot.groupIds
                    .map((gid) => groupMap.get(gid)?.shortName ?? gid)
                    .join(', ');

                  cells.push(
                    <td
                      key={`${day}-${p.index}-${slot.id}`}
                      colSpan={slot.duration}
                      draggable
                      onDragStart={() => setDraggingSlotId(slot.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDropOnCell(day, p.index)}
                      onClick={() => setEditingSlot({ ...slot })}
                      className={`border border-slate-200 p-1.5 align-top cursor-pointer transition-colors ${
                        slot.kind === 'homeroom'
                          ? 'bg-emerald-50 hover:bg-emerald-100'
                          : slot.locked
                            ? 'bg-indigo-50 hover:bg-indigo-100'
                            : 'bg-sky-50 hover:bg-sky-100'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-bold text-[11px] text-slate-900">
                          {slot.subjectCode}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleLock(slot.id);
                          }}
                          className={`p-0.5 rounded ${
                            slot.locked ? 'text-indigo-700' : 'text-slate-400 hover:text-slate-600'
                          }`}
                          title={slot.locked ? 'ปลดล็อกคาบ' : 'ล็อกคาบนี้ไว้'}
                        >
                          {slot.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        </button>
                      </div>
                      <div className="text-[11px] text-slate-700 line-clamp-2 leading-tight">
                        {slot.subjectName}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1">
                        {viewMode !== 'teacher' && teacher ? `${teacher.name} • ` : ''}
                        {viewMode !== 'group' ? `${groupsLabel} • ` : ''}
                        {room ? room.code : ''}
                      </div>
                    </td>,
                  );
                  pIdx += slot.duration;
                } else if (reserved) {
                  cells.push(
                    <td
                      key={`${day}-${p.index}`}
                      className="border border-slate-200 p-1.5 text-center bg-amber-50 text-amber-800 font-medium"
                    >
                      {reserved.label}
                    </td>,
                  );
                  pIdx += 1;
                } else {
                  const isLunchOption =
                    schedulingConfig.lunchBreakEnabled &&
                    schedulingConfig.lunchBreakPeriodOptions.includes(p.index);
                  cells.push(
                    <td
                      key={`${day}-${p.index}`}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDropOnCell(day, p.index)}
                      className={`border border-slate-200 p-1.5 text-center ${
                        isLunchOption ? 'bg-slate-50/70' : 'bg-white'
                      } hover:bg-sky-50/50`}
                    >
                      {isLunchOption && (
                        <span className="text-[10px] text-slate-300">ว่าง/พัก</span>
                      )}
                    </td>,
                  );
                  pIdx += 1;
                }
              }

              return (
                <tr key={day} className="h-20">
                  <td className="border border-slate-200 px-3 py-2 font-semibold bg-slate-50 text-slate-700">
                    {DAY_META[day].full}
                  </td>
                  {schedulingConfig.showFlagCeremony && dayIdx === 0 && (
                    <td
                      rowSpan={schedulingConfig.activeDays.length}
                      className="border border-slate-200 p-1 text-center bg-slate-50 text-slate-500 font-medium [writing-mode:vertical-rl] rotate-180"
                    >
                      {schedulingConfig.flagCeremonyLabel}
                    </td>
                  )}
                  {cells}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Validation & Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">คะแนนความเหมาะสมของตาราง</div>
          <div className="text-3xl font-bold text-slate-800 mt-1">{draft.score}</div>
          <div className="text-xs text-slate-500 mt-2">
            จัดลงตารางแล้ว {draft.slots.length} ช่วงคาบ • คาบที่ล็อก{' '}
            {draft.slots.filter((s) => s.locked).length} ช่วง
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h4 className="text-sm font-semibold text-rose-700 flex items-center gap-1.5 mb-2">
            <AlertTriangle className="w-4 h-4" />
            <span>เงื่อนไขบังคับที่ไม่ผ่าน ({draft.hardViolations.length + draft.unscheduled.length})</span>
          </h4>
          {draft.hardViolations.length === 0 && draft.unscheduled.length === 0 ? (
            <p className="text-xs text-emerald-700">ผ่านเงื่อนไขบังคับทั้งหมด</p>
          ) : (
            <ul className="text-xs text-rose-700 space-y-1 max-h-40 overflow-y-auto list-disc list-inside">
              {draft.unscheduled.map((u, idx) => (
                <li key={`u-${idx}`}>
                  จัดไม่ลง: {u.label} ({u.reason})
                </li>
              ))}
              {draft.hardViolations.map((msg, idx) => (
                <li key={`h-${idx}`}>{msg}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h4 className="text-sm font-semibold text-amber-700 flex items-center gap-1.5 mb-2">
            <AlertTriangle className="w-4 h-4" />
            <span>เงื่อนไขรอง / แจ้งเตือน ({draft.softViolations.length})</span>
          </h4>
          {draft.softViolations.length === 0 ? (
            <p className="text-xs text-emerald-700">ตรงตามเงื่อนไขรองทั้งหมด</p>
          ) : (
            <ul className="text-xs text-amber-800 space-y-1 max-h-40 overflow-y-auto list-disc list-inside">
              {draft.softViolations.map((msg, idx) => (
                <li key={`s-${idx}`}>{msg}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Edit Slot Modal */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">แก้ไขคาบเรียน</h3>
              <button type="button" onClick={() => setEditingSlot(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div>
                <div className="font-semibold text-slate-800">
                  {editingSlot.subjectCode} {editingSlot.subjectName}
                </div>
                <div className="text-xs text-slate-500">
                  จำนวน {editingSlot.duration} คาบติดต่อกัน
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">วัน</label>
                  <select
                    value={editingSlot.day}
                    onChange={(e) =>
                      setEditingSlot({ ...editingSlot, day: e.target.value as DayKey })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {schedulingConfig.activeDays.map((d) => (
                      <option key={d} value={d}>
                        {DAY_META[d].full}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">คาบเริ่มต้น</label>
                  <select
                    value={editingSlot.startPeriod}
                    onChange={(e) =>
                      setEditingSlot({ ...editingSlot, startPeriod: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {schedulingConfig.periods.map((p) => (
                      <option key={p.index} value={p.index}>
                        คาบ {p.index} ({p.start})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">ห้องเรียน</label>
                <select
                  value={editingSlot.roomId || ''}
                  onChange={(e) =>
                    setEditingSlot({ ...editingSlot, roomId: e.target.value || undefined })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">ไม่ระบุ</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code} — {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingSlot.locked)}
                  onChange={(e) => setEditingSlot({ ...editingSlot, locked: e.target.checked })}
                />
                <span>ล็อกคาบนี้ (ไม่ให้ระบบจัดตารางอัตโนมัติย้าย)</span>
              </label>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    const next = draft.slots.filter((s) => s.id !== editingSlot.id);
                    const updated = revalidate(next, draft.unscheduled);
                    if (updated) setDraft(updated);
                    setEditingSlot(null);
                  }}
                  className="px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-medium"
                >
                  ลบคาบนี้ออก
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingSlot(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = draft.slots.map((s) =>
                        s.id === editingSlot.id ? editingSlot : s,
                      );
                      const updated = revalidate(next, draft.unscheduled);
                      if (updated) setDraft(updated);
                      setEditingSlot(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-medium"
                  >
                    ตกลง
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
