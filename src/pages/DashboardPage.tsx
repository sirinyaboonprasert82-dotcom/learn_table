import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Database,
  DoorOpen,
  GraduationCap,
  Users,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { getTeacherWorkloadBounds } from '../services/firestoreService';

export function DashboardPage() {
  const {
    loading,
    error,
    teachers,
    subjects,
    studyGroups,
    rooms,
    assignments,
    timetables,
    activeSemesterId,
    schedulingConfig,
    runSeedExcel,
  } = useData();
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  const semAssignments = assignments.filter((a) => a.semesterId === activeSemesterId);
  const semTimetables = timetables.filter((t) => t.semesterId === activeSemesterId);

  const teacherHoursMap: Record<string, number> = {};
  for (const a of semAssignments) {
    teacherHoursMap[a.teacherId] = (teacherHoursMap[a.teacherId] ?? 0) + a.hoursPerWeek;
  }

  const handleSeed = async (force: boolean) => {
    if (
      force &&
      !window.confirm('ต้องการเขียนทับ/รีเซ็ตข้อมูลพื้นฐานทั้งหมดเป็นชุดข้อมูลเริ่มต้นจาก Excel ใช่หรือไม่?')
    ) {
      return;
    }
    setSeeding(true);
    setSeedMessage(null);
    try {
      const seeded = await runSeedExcel(force);
      setSeedMessage(
        seeded
          ? 'นำเข้าข้อมูลตั้งต้นจากไฟล์ Excel ลง Firebase เรียบร้อยแล้ว'
          : 'มีข้อมูลในระบบแล้ว (กด "รีเซ็ตข้อมูลจาก Excel" หากต้องการเขียนทับ)',
      );
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'นำเข้าข้อมูลไม่สำเร็จ');
    } finally {
      setSeeding(false);
    }
  };

  const stats = [
    { label: 'ครูผู้สอน', value: teachers.length, icon: Users, to: '/teachers', color: 'text-sky-600 bg-sky-50' },
    { label: 'รายวิชา', value: subjects.length, icon: BookOpen, to: '/subjects', color: 'text-indigo-600 bg-indigo-50' },
    { label: 'กลุ่มเรียน', value: studyGroups.length, icon: GraduationCap, to: '/groups', color: 'text-emerald-600 bg-emerald-50' },
    { label: 'ห้องเรียน', value: rooms.length, icon: DoorOpen, to: '/rooms', color: 'text-amber-600 bg-amber-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">ภาพรวมระบบจัดตารางสอน</h2>
          <p className="text-sm text-slate-500">
            สรุปข้อมูลพื้นฐาน ภาระงานสอน และสถานะตารางสอนของภาคเรียนที่เลือก
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {teachers.length === 0 ? (
            <button
              type="button"
              disabled={seeding}
              onClick={() => handleSeed(false)}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50"
            >
              <Database className="w-4 h-4" />
              <span>{seeding ? 'กำลังนำเข้า...' : 'นำเข้าข้อมูลจาก Excel (Seed)'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={seeding}
              onClick={() => handleSeed(true)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium flex items-center gap-2 disabled:opacity-50"
            >
              <Database className="w-4 h-4" />
              <span>รีเซ็ตข้อมูลตั้งต้นจาก Excel</span>
            </button>
          )}
          <Link
            to="/timetable"
            className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium flex items-center gap-2"
          >
            <CalendarClock className="w-4 h-4" />
            <span>ไปหน้าจัดตารางสอน</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}
      {seedMessage && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {seedMessage}
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              to={s.to}
              className="bg-white rounded-xl border border-slate-200 p-4 hover:border-sky-300 transition-colors flex items-center gap-4"
            >
              <div className={`p-3 rounded-xl ${s.color}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-800">{loading ? '...' : s.value}</div>
                <div className="text-xs text-slate-500">{s.label}</div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Workload Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-800">สรุปภาระสอนรายบุคคลเทียบเกณฑ์เงื่อนไข</h3>
              <p className="text-xs text-slate-500">
                อ้างอิงจากชีตเงื่อนไขพิเศษ ({semAssignments.length} รายการมอบหมายสอนในภาคเรียนนี้)
              </p>
            </div>
            <Link to="/rules" className="text-xs text-sky-600 hover:underline">
              แก้ไขเกณฑ์
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs">
                <tr>
                  <th className="text-left px-4 py-2.5">ครูผู้สอน</th>
                  <th className="text-left px-4 py-2.5">เกณฑ์ที่ผูกไว้</th>
                  <th className="text-center px-4 py-2.5">เกณฑ์ (ชม.)</th>
                  <th className="text-center px-4 py-2.5">ที่มอบหมาย</th>
                  <th className="text-center px-4 py-2.5">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachers.map((t) => {
                  const hours = teacherHoursMap[t.id] ?? 0;
                  const bounds = getTeacherWorkloadBounds(t, schedulingConfig);
                  const ok = hours >= bounds.min && hours <= bounds.max;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-medium text-slate-800">
                        <div>{t.name}</div>
                        {t.position && <div className="text-xs text-slate-400">{t.position}</div>}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600">{bounds.ruleLabel}</td>
                      <td className="px-4 py-2.5 text-center text-xs text-slate-600">
                        {bounds.min}–{bounds.max}
                      </td>
                      <td className="px-4 py-2.5 text-center font-semibold">{hours}</td>
                      <td className="px-4 py-2.5 text-center">
                        {hours === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600">
                            ยังไม่มอบหมาย
                          </span>
                        ) : ok ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-emerald-50 text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            ผ่านเกณฑ์
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-amber-50 text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {hours < bounds.min ? `ขาด ${bounds.min - hours}` : `เกิน ${hours - bounds.max}`}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {teachers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      ยังไม่มีข้อมูลครู กดปุ่ม &ldquo;นำเข้าข้อมูลจาก Excel (Seed)&rdquo; ด้านบนเพื่อเริ่มต้น
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Saved Timetables & Quick Info */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-800 mb-3">ตารางสอนที่บันทึกไว้</h3>
            {semTimetables.length === 0 ? (
              <p className="text-sm text-slate-400">ยังไม่มีตารางสอนในภาคเรียนนี้</p>
            ) : (
              <ul className="space-y-2">
                {semTimetables.map((tt) => (
                  <li
                    key={tt.id}
                    className="p-3 rounded-lg border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-800">{tt.name}</div>
                      <div className="text-xs text-slate-500">
                        {tt.slots.length} คาบ • คะแนน {tt.score}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${
                        tt.status === 'published'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tt.status === 'published' ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 text-sm space-y-2">
            <h3 className="font-semibold text-slate-800">สรุปเงื่อนไขที่ใช้งานอยู่</h3>
            <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside">
              <li>วันเปิดสอน: {schedulingConfig.activeDays.length} วัน/สัปดาห์</li>
              <li>จำนวนคาบ: {schedulingConfig.periods.length} คาบ/วัน (08:30–19:30)</li>
              <li>
                คาบพักผู้เรียน:{' '}
                {schedulingConfig.lunchBreakEnabled
                  ? `ว่างอย่างน้อย 1 คาบ (${schedulingConfig.lunchBreakPeriodOptions.join(' หรือ ')})`
                  : 'ไม่บังคับ'}
              </li>
              <li>คาบสงวน/กิจกรรม: {schedulingConfig.reservedSlots.length} ช่วงเวลา</li>
              <li>
                ตรวจเกณฑ์ภาระสอนครู:{' '}
                {schedulingConfig.enforceTeacherWorkloadBounds ? 'บังคับ (Hard)' : 'แจ้งเตือนเท่านั้น'}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
