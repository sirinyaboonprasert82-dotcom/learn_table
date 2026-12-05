import React, { useEffect, useState } from 'react';
import { Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { ALL_DAY_KEYS, DAY_META, DEFAULT_SCHEDULING_CONFIG } from '../data/seedData';
import { useData } from '../contexts/DataContext';
import { DayKey, SchedulingConfig, WorkloadRule } from '../types';

export function SchedulingRulesPage() {
  const { schedulingConfig, updateSchedulingConfig } = useData();
  const [config, setConfig] = useState<SchedulingConfig>(schedulingConfig);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setConfig(schedulingConfig);
  }, [schedulingConfig]);

  const toggleDay = (day: DayKey) => {
    const exists = config.activeDays.includes(day);
    const next = exists
      ? config.activeDays.filter((d) => d !== day)
      : ALL_DAY_KEYS.filter((d) => d === day || config.activeDays.includes(d));
    setConfig({ ...config, activeDays: next });
  };

  const toggleLunchPeriod = (periodIdx: number) => {
    const exists = config.lunchBreakPeriodOptions.includes(periodIdx);
    const next = exists
      ? config.lunchBreakPeriodOptions.filter((p) => p !== periodIdx)
      : [...config.lunchBreakPeriodOptions, periodIdx].sort((a, b) => a - b);
    setConfig({ ...config, lunchBreakPeriodOptions: next });
  };

  const addReservedSlot = () => {
    setConfig({
      ...config,
      reservedSlots: [
        ...config.reservedSlots,
        { id: `res-${Date.now()}`, day: 'wed', period: 8, label: 'กิจกรรม' },
      ],
    });
  };

  const addWorkloadRule = () => {
    const newRule: WorkloadRule = {
      id: `rule-${Date.now()}`,
      label: 'เงื่อนไขใหม่',
      roleCategory: 'normal',
      levelScope: 'ปวช.',
      minHours: 18,
      maxHours: 50,
    };
    setConfig({ ...config, workloadRules: [...config.workloadRules, newRule] });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      await updateSchedulingConfig(config);
      setSavedMsg('บันทึกเงื่อนไขการจัดตารางสอนเรียบร้อยแล้ว มีผลทันทีในการจัดตารางครั้งถัดไป');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmitWrap(handleSave)} className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            ตั้งค่าเงื่อนไขการจัดตารางสอน (Dynamic Rules)
          </h2>
          <p className="text-sm text-slate-500">
            ปรับแก้เงื่อนไข Hard/Soft Constraints เกณฑ์ชั่วโมงสอน และคาบกิจกรรมได้โดยไม่ต้องแก้โค้ด
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setConfig(DEFAULT_SCHEDULING_CONFIG)}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>คืนค่าเริ่มต้น</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'กำลังบันทึก...' : 'บันทึกเงื่อนไข'}</span>
          </button>
        </div>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {savedMsg}
        </div>
      )}

      {/* Days & Periods */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h3 className="font-semibold text-slate-800">1. วันเรียนและโครงสร้างคาบเวลา</h3>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-2">วันที่เปิดการเรียนการสอน</label>
          <div className="flex flex-wrap gap-2">
            {ALL_DAY_KEYS.map((d) => {
              const active = config.activeDays.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={`px-3 py-1.5 rounded-lg text-sm border ${
                    active
                      ? 'bg-sky-600 text-white border-sky-600 font-medium'
                      : 'bg-white text-slate-600 border-slate-300'
                  }`}
                >
                  {DAY_META[d].full}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={config.showFlagCeremony}
              onChange={(e) => setConfig({ ...config, showFlagCeremony: e.target.checked })}
            />
            <span>แสดงแถบกิจกรรมหน้าเสาธงในตาราง</span>
          </label>
          <div>
            <label className="block text-xs text-slate-600 mb-1">เวลาหน้าเสาธง</label>
            <input
              type="text"
              value={config.flagCeremonyTime}
              onChange={(e) => setConfig({ ...config, flagCeremonyTime: e.target.value })}
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">ข้อความ</label>
            <input
              type="text"
              value={config.flagCeremonyLabel}
              onChange={(e) => setConfig({ ...config, flagCeremonyLabel: e.target.value })}
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-slate-200 rounded-lg">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 text-left">คาบ</th>
                <th className="px-3 py-2 text-left">ชื่อแสดง</th>
                <th className="px-3 py-2 text-left">เวลาเริ่ม</th>
                <th className="px-3 py-2 text-left">เวลาสิ้นสุด</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {config.periods.map((p, idx) => (
                <tr key={p.index}>
                  <td className="px-3 py-1.5 font-semibold">{p.index}</td>
                  <td className="px-3 py-1.5">
                    <input
                      type="text"
                      value={p.label}
                      onChange={(e) => {
                        const next = [...config.periods];
                        next[idx] = { ...p, label: e.target.value };
                        setConfig({ ...config, periods: next });
                      }}
                      className="px-2 py-1 border border-slate-200 rounded text-xs w-28"
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      type="text"
                      value={p.start}
                      onChange={(e) => {
                        const next = [...config.periods];
                        next[idx] = { ...p, start: e.target.value };
                        setConfig({ ...config, periods: next });
                      }}
                      className="px-2 py-1 border border-slate-200 rounded text-xs w-24"
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      type="text"
                      value={p.end}
                      onChange={(e) => {
                        const next = [...config.periods];
                        next[idx] = { ...p, end: e.target.value };
                        setConfig({ ...config, periods: next });
                      }}
                      className="px-2 py-1 border border-slate-200 rounded text-xs w-24"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lunch Break & Reserved Activity Slots */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h3 className="font-semibold text-slate-800">2. เงื่อนไขคาบพักผู้เรียน (Hard Constraint)</h3>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={config.lunchBreakEnabled}
              onChange={(e) => setConfig({ ...config, lunchBreakEnabled: e.target.checked })}
            />
            <span>บังคับให้ผู้เรียนแต่ละกลุ่มได้พักอย่างน้อย 1 คาบต่อวัน</span>
          </label>
          <div>
            <label className="block text-xs text-slate-600 mb-2">คาบที่อนุญาตให้เป็นคาบพัก</label>
            <div className="flex flex-wrap gap-1.5">
              {config.periods.map((p) => {
                const selected = config.lunchBreakPeriodOptions.includes(p.index);
                return (
                  <button
                    key={p.index}
                    type="button"
                    onClick={() => toggleLunchPeriod(p.index)}
                    className={`px-2.5 py-1 rounded text-xs border ${
                      selected
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    คาบ {p.index}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">3. ช่วงเวลาสงวน / คาบกิจกรรม</h3>
            <button
              type="button"
              onClick={addReservedSlot}
              className="px-2.5 py-1 rounded bg-sky-50 text-sky-700 text-xs font-medium flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มคาบสงวน</span>
            </button>
          </div>
          <div className="space-y-2">
            {config.reservedSlots.map((slot, idx) => (
              <div key={slot.id} className="flex items-center gap-2">
                <select
                  value={slot.day}
                  onChange={(e) => {
                    const next = [...config.reservedSlots];
                    next[idx] = { ...slot, day: e.target.value as DayKey };
                    setConfig({ ...config, reservedSlots: next });
                  }}
                  className="px-2 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  {config.activeDays.map((d) => (
                    <option key={d} value={d}>
                      {DAY_META[d].full}
                    </option>
                  ))}
                </select>
                <select
                  value={slot.period}
                  onChange={(e) => {
                    const next = [...config.reservedSlots];
                    next[idx] = { ...slot, period: Number(e.target.value) };
                    setConfig({ ...config, reservedSlots: next });
                  }}
                  className="px-2 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  {config.periods.map((p) => (
                    <option key={p.index} value={p.index}>
                      คาบ {p.index} ({p.start})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={slot.label}
                  onChange={(e) => {
                    const next = [...config.reservedSlots];
                    next[idx] = { ...slot, label: e.target.value };
                    setConfig({ ...config, reservedSlots: next });
                  }}
                  className="flex-1 px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setConfig({
                      ...config,
                      reservedSlots: config.reservedSlots.filter((r) => r.id !== slot.id),
                    })
                  }
                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Workload Rules */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-800">
              4. เกณฑ์ชั่วโมงสอนครู (จากชีตเงื่อนไขพิเศษ — ปรับแก้ได้)
            </h3>
            <label className="flex items-center gap-2 text-xs text-slate-600 mt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enforceTeacherWorkloadBounds}
                onChange={(e) =>
                  setConfig({ ...config, enforceTeacherWorkloadBounds: e.target.checked })
                }
              />
              <span>บังคับตรวจสอบเกณฑ์ชั่วโมงสอนเป็น Hard Constraint (หากปิดไว้จะแสดงเป็นแจ้งเตือนแทน)</span>
            </label>
          </div>
          <button
            type="button"
            onClick={addWorkloadRule}
            className="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-medium flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>เพิ่มเกณฑ์</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-slate-200">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 text-left">ชื่อเกณฑ์</th>
                <th className="px-3 py-2 text-left">ประเภทตำแหน่ง</th>
                <th className="px-3 py-2 text-left">ระดับ</th>
                <th className="px-3 py-2 text-center">ขั้นต่ำ (ชม.)</th>
                <th className="px-3 py-2 text-center">สูงสุด (ชม.)</th>
                <th className="px-3 py-2 text-left">หมายเหตุ</th>
                <th className="px-3 py-2 text-right">ลบ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {config.workloadRules.map((rule, idx) => (
                <tr key={rule.id}>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      value={rule.label}
                      onChange={(e) => {
                        const next = [...config.workloadRules];
                        next[idx] = { ...rule, label: e.target.value };
                        setConfig({ ...config, workloadRules: next });
                      }}
                      className="w-full px-2 py-1 border border-slate-200 rounded"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={rule.roleCategory}
                      onChange={(e) => {
                        const next = [...config.workloadRules];
                        next[idx] = {
                          ...rule,
                          roleCategory: e.target.value as WorkloadRule['roleCategory'],
                        };
                        setConfig({ ...config, workloadRules: next });
                      }}
                      className="px-2 py-1 border border-slate-200 rounded bg-white"
                    >
                      <option value="normal">ครูปกติ</option>
                      <option value="head">หน.งาน/หน.แผนก</option>
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={rule.levelScope}
                      onChange={(e) => {
                        const next = [...config.workloadRules];
                        next[idx] = {
                          ...rule,
                          levelScope: e.target.value as WorkloadRule['levelScope'],
                        };
                        setConfig({ ...config, workloadRules: next });
                      }}
                      className="px-2 py-1 border border-slate-200 rounded bg-white"
                    >
                      <option value="ปวช.">ปวช.</option>
                      <option value="ปวส.">ปวส.</option>
                      <option value="2 ระดับ">2 ระดับ</option>
                    </select>
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={rule.minHours}
                      onChange={(e) => {
                        const next = [...config.workloadRules];
                        next[idx] = { ...rule, minHours: Number(e.target.value) };
                        setConfig({ ...config, workloadRules: next });
                      }}
                      className="w-16 px-2 py-1 border border-slate-200 rounded text-center"
                    />
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={rule.maxHours}
                      onChange={(e) => {
                        const next = [...config.workloadRules];
                        next[idx] = { ...rule, maxHours: Number(e.target.value) };
                        setConfig({ ...config, workloadRules: next });
                      }}
                      className="w-16 px-2 py-1 border border-slate-200 rounded text-center"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      value={rule.note || ''}
                      onChange={(e) => {
                        const next = [...config.workloadRules];
                        next[idx] = { ...rule, note: e.target.value };
                        setConfig({ ...config, workloadRules: next });
                      }}
                      className="w-full px-2 py-1 border border-slate-200 rounded"
                    />
                  </td>
                  <td className="px-2 py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          workloadRules: config.workloadRules.filter((r) => r.id !== rule.id),
                        })
                      }
                      className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Soft Weights */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h3 className="font-semibold text-slate-800">5. น้ำหนักความสำคัญของเงื่อนไขรอง (Soft Constraints)</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block text-slate-600 mb-1">คาบที่ครูไม่สะดวกสอน</label>
            <input
              type="number"
              min={0}
              value={config.softWeights.teacherUnavailable}
              onChange={(e) =>
                setConfig({
                  ...config,
                  softWeights: { ...config.softWeights, teacherUnavailable: Number(e.target.value) },
                })
              }
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">คาบ Homeroom</label>
            <input
              type="number"
              min={0}
              value={config.softWeights.homeroom}
              onChange={(e) =>
                setConfig({
                  ...config,
                  softWeights: { ...config.softWeights, homeroom: Number(e.target.value) },
                })
              }
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">กระจายคาบคนละวัน</label>
            <input
              type="number"
              min={0}
              value={config.softWeights.blockSpread}
              onChange={(e) =>
                setConfig({
                  ...config,
                  softWeights: { ...config.softWeights, blockSpread: Number(e.target.value) },
                })
              }
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">ลดคาบว่างฟันหลอผู้เรียน</label>
            <input
              type="number"
              min={0}
              value={config.softWeights.minimizeGaps}
              onChange={(e) =>
                setConfig({
                  ...config,
                  softWeights: { ...config.softWeights, minimizeGaps: Number(e.target.value) },
                })
              }
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>
      </div>
    </form>
  );
}

function handleSubmitWrap(fn: (e: React.FormEvent) => Promise<void>) {
  return (e: React.FormEvent) => {
    void fn(e);
  };
}
