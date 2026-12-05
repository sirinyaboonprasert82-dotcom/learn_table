import React, { useState } from 'react';
import { Clock, Edit2, Home, Plus, Trash2, X } from 'lucide-react';
import { DAY_META } from '../data/seedData';
import { useData } from '../contexts/DataContext';
import { getTeacherWorkloadBounds } from '../services/firestoreService';
import { DayKey, Teacher, UnavailableSlot } from '../types';

const emptyTeacher = (): Teacher => ({
  id: '',
  code: '',
  name: '',
  education: '',
  position: 'ครู',
  isHead: false,
  workloadRuleId: 'rule-normal-voc',
  unavailableSlots: [],
  homeroom: { enabled: false, groupId: '', duration: 1 },
  loginEmail: '',
});

export function TeachersPage() {
  const { teachers, studyGroups, schedulingConfig, saveTeacher, deleteTeacher } = useData();
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = teachers.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.code.toLowerCase().includes(search.toLowerCase()),
  );

  const toggleUnavailable = (day: DayKey, period: number) => {
    if (!editing) return;
    const exists = editing.unavailableSlots.some((u) => u.day === day && u.period === period);
    const next: UnavailableSlot[] = exists
      ? editing.unavailableSlots.filter((u) => !(u.day === day && u.period === period))
      : [...editing.unavailableSlots, { day, period }];
    setEditing({ ...editing, unavailableSlots: next });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const id = editing.id || editing.code.trim() || `t-${Date.now()}`;
      await saveTeacher({
        ...editing,
        id,
        code: editing.code.trim() || id,
        name: editing.name.trim(),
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
          <h2 className="text-xl font-bold text-slate-800">ข้อมูลครูผู้สอน</h2>
          <p className="text-sm text-slate-500">
            จัดการรายชื่อครู เกณฑ์ภาระสอน ช่วงเวลาที่ไม่สะดวกสอน และคาบ Homeroom
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(emptyTeacher())}
          className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มครูผู้สอน</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ค้นหาด้วยรหัสหรือชื่อครู..."
          className="w-full max-w-sm px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
        />

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs">
              <tr>
                <th className="text-left px-3 py-2.5">รหัส</th>
                <th className="text-left px-3 py-2.5">ชื่อ-สกุล</th>
                <th className="text-left px-3 py-2.5">วุฒิ / ตำแหน่ง</th>
                <th className="text-center px-3 py-2.5">เกณฑ์สอน (ชม.)</th>
                <th className="text-center px-3 py-2.5">เงื่อนไขรอง</th>
                <th className="text-right px-3 py-2.5">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((t) => {
                const bounds = getTeacherWorkloadBounds(t, schedulingConfig);
                const hrGroup = studyGroups.find((g) => g.id === t.homeroom?.groupId);
                return (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{t.code}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">{t.name}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-600">
                      <div>{t.education}</div>
                      <div className="text-slate-400">{t.position || 'ครู'}</div>
                    </td>
                    <td className="px-3 py-2.5 text-center text-xs">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                        {bounds.min}–{bounds.max}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center text-xs">
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        {t.unavailableSlots.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-700">
                            <Clock className="w-3 h-3" />
                            งดสอน {t.unavailableSlots.length} คาบ
                          </span>
                        )}
                        {t.homeroom?.enabled && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-50 text-sky-700">
                            <Home className="w-3 h-3" />
                            HR {hrGroup?.shortName || t.homeroom.groupId}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => setEditing({ ...t })}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                          title="แก้ไข"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`ลบข้อมูลครู "${t.name}" ใช่หรือไม่?`)) {
                              deleteTeacher(t.id);
                            }
                          }}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="ลบ"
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

      {/* Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="font-bold text-slate-800">
                {editing.id ? 'แก้ไขข้อมูลครูผู้สอน' : 'เพิ่มครูผู้สอนใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">รหัสครู</label>
                  <input
                    type="text"
                    required
                    value={editing.code}
                    onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                    placeholder="เช่น 901011"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อ-สกุล</label>
                  <input
                    type="text"
                    required
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="เช่น นายสมชาย ใจดี"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">วุฒิการศึกษา</label>
                  <input
                    type="text"
                    value={editing.education}
                    onChange={(e) => setEditing({ ...editing, education: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ตำแหน่ง</label>
                  <input
                    type="text"
                    value={editing.position}
                    onChange={(e) => setEditing({ ...editing, position: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    เกณฑ์ภาระสอน (จากชีตเงื่อนไขพิเศษ)
                  </label>
                  <select
                    value={editing.workloadRuleId || ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        workloadRuleId: e.target.value,
                        isHead: e.target.value.includes('head'),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {schedulingConfig.workloadRules.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label} ({r.minHours}–{r.maxHours} ชม.)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      กำหนด Min เอง (ถ้ามี)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={editing.customMinHours ?? ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          customMinHours: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                      placeholder="ตามเกณฑ์"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      กำหนด Max เอง (ถ้ามี)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={editing.customMaxHours ?? ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          customMaxHours: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                      placeholder="ตามเกณฑ์"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Homeroom Soft Constraint */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/60">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.homeroom?.enabled)}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        homeroom: {
                          enabled: e.target.checked,
                          groupId: editing.homeroom?.groupId || studyGroups[0]?.id || '',
                          preferredDay: editing.homeroom?.preferredDay,
                          preferredPeriod: editing.homeroom?.preferredPeriod,
                          duration: 1,
                        },
                      })
                    }
                    className="rounded text-sky-600"
                  />
                  <span>กำหนดคาบ Homeroom (Soft Constraint — จำนวน 1 คาบ)</span>
                </label>

                {editing.homeroom?.enabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">กลุ่มเรียนที่ปรึกษา</label>
                      <select
                        value={editing.homeroom.groupId}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            homeroom: { ...editing.homeroom!, groupId: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
                      >
                        {studyGroups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.shortName} - {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">วันที่ต้องการ (ไม่บังคับ)</label>
                      <select
                        value={editing.homeroom.preferredDay || ''}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            homeroom: {
                              ...editing.homeroom!,
                              preferredDay: (e.target.value || undefined) as DayKey | undefined,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
                      >
                        <option value="">ให้ระบบเลือกอัตโนมัติ</option>
                        {schedulingConfig.activeDays.map((d) => (
                          <option key={d} value={d}>
                            {DAY_META[d].full}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">คาบที่ต้องการ (ไม่บังคับ)</label>
                      <select
                        value={editing.homeroom.preferredPeriod || ''}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            homeroom: {
                              ...editing.homeroom!,
                              preferredPeriod: e.target.value ? Number(e.target.value) : undefined,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
                      >
                        <option value="">ให้ระบบเลือกอัตโนมัติ</option>
                        {schedulingConfig.periods.map((p) => (
                          <option key={p.index} value={p.index}>
                            {p.label} ({p.start}–{p.end})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Unavailable Slots Soft Constraint */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-800">
                    ช่วงเวลาที่ไม่สะดวกสอน (Soft Constraint — คลิกเพื่อเลือก/ยกเลิก)
                  </label>
                  {editing.unavailableSlots.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, unavailableSlots: [] })}
                      className="text-xs text-rose-600 hover:underline"
                    >
                      ล้างทั้งหมด
                    </button>
                  )}
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-2 py-1.5 text-left">วัน/คาบ</th>
                        {schedulingConfig.periods.map((p) => (
                          <th key={p.index} className="px-1.5 py-1.5 text-center">
                            <div>{p.index}</div>
                            <div className="text-[10px] font-normal text-slate-400">{p.start}</div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {schedulingConfig.activeDays.map((day) => (
                        <tr key={day}>
                          <td className="px-2 py-1.5 font-medium text-slate-700 whitespace-nowrap">
                            {DAY_META[day].short}
                          </td>
                          {schedulingConfig.periods.map((p) => {
                            const selected = editing.unavailableSlots.some(
                              (u) => u.day === day && u.period === p.index,
                            );
                            return (
                              <td key={p.index} className="p-1 text-center">
                                <button
                                  type="button"
                                  onClick={() => toggleUnavailable(day, p.index)}
                                  className={`w-7 h-7 rounded text-[11px] font-medium transition-colors ${
                                    selected
                                      ? 'bg-amber-500 text-white'
                                      : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                  }`}
                                >
                                  {selected ? 'งด' : '-'}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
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
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium disabled:opacity-50"
                >
                  {saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
