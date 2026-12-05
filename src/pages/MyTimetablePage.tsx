import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Printer } from 'lucide-react';
import { DAY_META } from '../data/seedData';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';

export function MyTimetablePage() {
  const { profile } = useAuth();
  const {
    activeSemesterId,
    semesters,
    teachers,
    studyGroups,
    rooms,
    timetables,
    schedulingConfig,
  } = useData();

  const teacher = teachers.find((t) => t.id === profile?.teacherId);
  const semester = semesters.find((s) => s.id === activeSemesterId);
  const semTimetables = timetables.filter((t) => t.semesterId === activeSemesterId);
  const activeTimetable =
    semTimetables.find((t) => t.status === 'published') ?? semTimetables[0];

  const groupMap = new Map(studyGroups.map((g) => [g.id, g]));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  if (!teacher) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 max-w-xl">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
          <div>
            <h2 className="font-bold text-amber-900">บัญชียังไม่ได้เชื่อมกับข้อมูลครูผู้สอน</h2>
            <p className="text-sm text-amber-800 mt-1">
              กรุณาติดต่อผู้ดูแลระบบ (Admin) เพื่อเชื่อมบัญชีของคุณกับรหัสครูในเมนู &ldquo;จัดการผู้ใช้งาน&rdquo;
            </p>
          </div>
        </div>
      </div>
    );
  }

  const mySlots = activeTimetable
    ? activeTimetable.slots.filter((s) => s.teacherId === teacher.id)
    : [];
  const totalHours = mySlots.reduce((sum, s) => sum + s.duration, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">ตารางสอนของฉัน — {teacher.name}</h2>
          <p className="text-sm text-slate-500">
            {semester?.label || '-'} •{' '}
            {activeTimetable
              ? `${activeTimetable.name} (${activeTimetable.status === 'published' ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'})`
              : 'ยังไม่มีตารางสอนในภาคเรียนนี้'}
            {mySlots.length > 0 && ` • รวม ${totalHours} คาบ/สัปดาห์`}
          </p>
        </div>
        <Link
          to="/print"
          className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium flex items-center gap-2"
        >
          <Printer className="w-4 h-4" />
          <span>พิมพ์ตารางสอน</span>
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[960px]">
          <thead>
            <tr className="bg-slate-100 text-slate-700">
              <th className="border border-slate-200 px-3 py-2 w-24">วัน / คาบ</th>
              {schedulingConfig.showFlagCeremony && (
                <th className="border border-slate-200 px-2 py-2 w-16 text-center">
                  <div>08:00-08:30</div>
                  <div className="text-[10px] font-normal">หน้าเสาธง</div>
                </th>
              )}
              {schedulingConfig.periods.map((p) => (
                <th key={p.index} className="border border-slate-200 px-2 py-2 text-center">
                  <div className="font-bold">{p.index}</div>
                  <div className="text-[10px] font-normal text-slate-500">
                    {p.start}-{p.end}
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
                const slot = mySlots.find((s) => s.day === day && s.startPeriod === p.index);

                if (slot) {
                  const groupNames = slot.groupIds
                    .map((gid) => groupMap.get(gid)?.shortName ?? gid)
                    .join(', ');
                  const room = slot.roomId ? roomMap.get(slot.roomId) : undefined;
                  cells.push(
                    <td
                      key={p.index}
                      colSpan={slot.duration}
                      className={`border border-slate-200 p-1.5 text-center align-middle ${
                        slot.kind === 'homeroom'
                          ? 'bg-emerald-50 text-emerald-900'
                          : 'bg-sky-50 text-sky-950'
                      }`}
                    >
                      <div className="font-bold text-[11px]">{slot.subjectCode}</div>
                      <div className="text-[11px] line-clamp-2">{slot.subjectName}</div>
                      <div className="text-[10px] text-slate-600 mt-0.5">
                        {groupNames} {room ? `• ${room.code}` : ''}
                      </div>
                    </td>,
                  );
                  pIdx += slot.duration;
                } else if (reserved) {
                  cells.push(
                    <td
                      key={p.index}
                      className="border border-slate-200 p-1.5 text-center bg-amber-50 text-amber-800 font-medium"
                    >
                      {reserved.label}
                    </td>,
                  );
                  pIdx += 1;
                } else {
                  cells.push(
                    <td key={p.index} className="border border-slate-200 p-1.5 bg-white" />,
                  );
                  pIdx += 1;
                }
              }

              return (
                <tr key={day} className="h-16">
                  <td className="border border-slate-200 px-3 py-2 font-semibold bg-slate-50 text-slate-700">
                    {DAY_META[day].full}
                  </td>
                  {schedulingConfig.showFlagCeremony && dayIdx === 0 && (
                    <td
                      rowSpan={schedulingConfig.activeDays.length}
                      className="border border-slate-200 p-2 text-center bg-slate-50 text-slate-500 font-medium [writing-mode:vertical-rl] rotate-180"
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
    </div>
  );
}
