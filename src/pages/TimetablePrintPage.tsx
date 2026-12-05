import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { DAY_META } from '../data/seedData';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';

export function TimetablePrintPage() {
  const { profile } = useAuth();
  const {
    activeSemesterId,
    semesters,
    schoolSettings,
    schedulingConfig,
    teachers,
    subjects,
    studyGroups,
    rooms,
    timetables,
  } = useData();

  const isAdmin = profile?.role === 'admin';
  const semTimetables = timetables.filter((t) => t.semesterId === activeSemesterId);
  const defaultTt = semTimetables.find((t) => t.status === 'published') ?? semTimetables[0];

  const [selectedTimetableId, setSelectedTimetableId] = useState(defaultTt?.id || '');
  const [printFor, setPrintFor] = useState<'teacher' | 'group'>('teacher');
  const [targetId, setTargetId] = useState(
    !isAdmin && profile?.teacherId ? profile.teacherId : teachers[0]?.id || '',
  );

  const activeTt =
    semTimetables.find((t) => t.id === selectedTimetableId) ?? defaultTt;

  const effectiveTargetId = !isAdmin && profile?.teacherId ? profile.teacherId : targetId;
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const groupMap = useMemo(() => new Map(studyGroups.map((g) => [g.id, g])), [studyGroups]);
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);

  const semester = semesters.find((s) => s.id === activeSemesterId);
  const selectedTeacher = printFor === 'teacher' ? teacherMap.get(effectiveTargetId) : undefined;
  const selectedGroup = printFor === 'group' ? groupMap.get(effectiveTargetId) : undefined;

  const filteredSlots = useMemo(() => {
    if (!activeTt) return [];
    return activeTt.slots.filter((s) =>
      printFor === 'teacher'
        ? s.teacherId === effectiveTargetId
        : s.groupIds.includes(effectiveTargetId),
    );
  }, [activeTt, printFor, effectiveTargetId]);

  // Summarize subjects in the top-right table matching Excel sheet `ตัวอย่างตารางสอน`
  const subjectSummaries = useMemo(() => {
    const map = new Map<
      string,
      { code: string; name: string; theory: number; practice: number; credit: number; hours: number }
    >();
    for (const slot of filteredSlots) {
      const key = slot.subjectCode || slot.kind;
      const sub = slot.subjectId ? subjectMap.get(slot.subjectId) : undefined;
      const prev = map.get(key);
      if (prev) {
        prev.hours += slot.duration;
      } else {
        map.set(key, {
          code: slot.subjectCode || '-',
          name: slot.subjectName || '-',
          theory: sub?.theory ?? 0,
          practice: sub?.practice ?? 0,
          credit: sub?.credit ?? 0,
          hours: slot.duration,
        });
      }
    }
    return Array.from(map.values());
  }, [filteredSlots, subjectMap]);

  const totals = subjectSummaries.reduce(
    (acc, r) => ({
      theory: acc.theory + r.theory,
      practice: acc.practice + r.practice,
      credit: acc.credit + r.credit,
      hours: acc.hours + r.hours,
    }),
    { theory: 0, practice: 0, credit: 0, hours: 0 },
  );

  return (
    <div className="space-y-4">
      {/* Controls (Hidden when printing) */}
      <div className="no-print bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <>
              <select
                value={activeTt?.id || ''}
                onChange={(e) => setSelectedTimetableId(e.target.value)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {semTimetables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>

              <select
                value={printFor}
                onChange={(e) => {
                  const nextMode = e.target.value as 'teacher' | 'group';
                  setPrintFor(nextMode);
                  setTargetId(
                    nextMode === 'teacher' ? teachers[0]?.id || '' : studyGroups[0]?.id || '',
                  );
                }}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="teacher">พิมพ์ตารางครูผู้สอน</option>
                <option value="group">พิมพ์ตารางกลุ่มเรียน</option>
              </select>

              <select
                value={effectiveTargetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {printFor === 'teacher'
                  ? teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))
                  : studyGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.shortName} — {g.name}
                      </option>
                    ))}
              </select>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium flex items-center gap-2"
        >
          <Printer className="w-4 h-4" />
          <span>พิมพ์ / บันทึกเป็น PDF</span>
        </button>
      </div>

      {/* Printable Official Layout */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 print:border-0 print:p-0 space-y-4 text-black">
        {/* Top Section: Info + Subject Summary */}
        <div className="grid grid-cols-12 gap-4 items-start">
          <div className="col-span-12 md:col-span-5 text-xs space-y-1">
            <div className="text-base font-bold">{schoolSettings.schoolName}</div>
            <div className="font-semibold">
              {semester ? `ภาคเรียนที่ ${semester.term}/${semester.academicYear}` : 'ภาคเรียน'}
            </div>
            {selectedTeacher ? (
              <>
                <div>
                  <span className="font-semibold">ผู้สอน:</span> {selectedTeacher.name}
                </div>
                <div>
                  <span className="font-semibold">วุฒิการศึกษา:</span> {selectedTeacher.education || '-'}
                </div>
                <div>
                  <span className="font-semibold">แผนกวิชา:</span> {schoolSettings.departmentName}
                </div>
                <div>
                  <span className="font-semibold">หน้าที่พิเศษ:</span> {selectedTeacher.position || '-'}
                </div>
              </>
            ) : selectedGroup ? (
              <>
                <div>
                  <span className="font-semibold">กลุ่มเรียน:</span> {selectedGroup.shortName} ({selectedGroup.name})
                </div>
                <div>
                  <span className="font-semibold">รหัสกลุ่ม:</span> {selectedGroup.code}
                </div>
                <div>
                  <span className="font-semibold">แผนกวิชา:</span> {schoolSettings.departmentName}
                </div>
                <div>
                  <span className="font-semibold">จำนวนผู้เรียน:</span> {selectedGroup.studentCount} คน
                </div>
              </>
            ) : null}
          </div>

          <div className="col-span-12 md:col-span-7">
            <table className="w-full text-[11px] border-collapse border border-slate-800">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-800 px-2 py-1 text-left w-24">รหัสวิชา</th>
                  <th className="border border-slate-800 px-2 py-1 text-left">ชื่อรายวิชา</th>
                  <th className="border border-slate-800 px-1.5 py-1 text-center w-8">ท.</th>
                  <th className="border border-slate-800 px-1.5 py-1 text-center w-8">ป.</th>
                  <th className="border border-slate-800 px-1.5 py-1 text-center w-8">น.</th>
                  <th className="border border-slate-800 px-1.5 py-1 text-center w-8">ช.</th>
                </tr>
              </thead>
              <tbody>
                {subjectSummaries.map((row) => (
                  <tr key={row.code}>
                    <td className="border border-slate-800 px-2 py-0.5 font-mono">{row.code}</td>
                    <td className="border border-slate-800 px-2 py-0.5">{row.name}</td>
                    <td className="border border-slate-800 px-1.5 py-0.5 text-center">{row.theory}</td>
                    <td className="border border-slate-800 px-1.5 py-0.5 text-center">{row.practice}</td>
                    <td className="border border-slate-800 px-1.5 py-0.5 text-center">{row.credit}</td>
                    <td className="border border-slate-800 px-1.5 py-0.5 text-center font-semibold">
                      {row.hours}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={2} className="border border-slate-800 px-2 py-1 text-right">
                    รวม
                  </td>
                  <td className="border border-slate-800 px-1.5 py-1 text-center">{totals.theory}</td>
                  <td className="border border-slate-800 px-1.5 py-1 text-center">{totals.practice}</td>
                  <td className="border border-slate-800 px-1.5 py-1 text-center">{totals.credit}</td>
                  <td className="border border-slate-800 px-1.5 py-1 text-center">{totals.hours}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Timetable Matrix */}
        <table className="w-full text-[11px] border-collapse border border-slate-800">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-800 px-2 py-1.5 w-20">วัน / คาบ</th>
              {schedulingConfig.showFlagCeremony && (
                <th className="border border-slate-800 px-1 py-1.5 w-14 text-center text-[10px]">
                  {schedulingConfig.flagCeremonyTime}
                </th>
              )}
              {schedulingConfig.periods.map((p) => (
                <th key={p.index} className="border border-slate-800 px-1 py-1 text-center">
                  <div>{p.index}</div>
                  <div className="text-[9px] font-normal">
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
                const slot = filteredSlots.find((s) => s.day === day && s.startPeriod === p.index);
                if (slot) {
                  const room = slot.roomId ? roomMap.get(slot.roomId) : undefined;
                  const teacher = slot.teacherId ? teacherMap.get(slot.teacherId) : undefined;
                  const groupsLabel = slot.groupIds
                    .map((gid) => {
                      const g = groupMap.get(gid);
                      return g ? `${g.shortName} (${g.studentCount})` : gid;
                    })
                    .join(' + ');

                  cells.push(
                    <td
                      key={`${day}-${p.index}`}
                      colSpan={slot.duration}
                      className="border border-slate-800 p-1 text-center align-middle"
                    >
                      <div className="font-bold">{slot.subjectCode}</div>
                      <div>{room?.code || ''}</div>
                      <div className="text-[10px]">
                        {printFor === 'teacher' ? groupsLabel : teacher?.name || ''}
                      </div>
                    </td>,
                  );
                  pIdx += slot.duration;
                } else if (reserved) {
                  cells.push(
                    <td
                      key={`${day}-${p.index}`}
                      className="border border-slate-800 p-1 text-center bg-slate-100 font-medium"
                    >
                      {reserved.label}
                    </td>,
                  );
                  pIdx += 1;
                } else {
                  cells.push(<td key={`${day}-${p.index}`} className="border border-slate-800 p-1" />);
                  pIdx += 1;
                }
              }

              return (
                <tr key={day} className="h-14">
                  <td className="border border-slate-800 px-2 py-1 font-semibold">
                    {DAY_META[day].full}
                  </td>
                  {schedulingConfig.showFlagCeremony && dayIdx === 0 && (
                    <td
                      rowSpan={schedulingConfig.activeDays.length}
                      className="border border-slate-800 p-1 text-center [writing-mode:vertical-rl] rotate-180"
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

        {/* Signatories */}
        <div className="grid grid-cols-4 gap-4 pt-6 text-center text-[11px]">
          <div>
            <div>ลงชื่อ..............................................</div>
            <div className="mt-1">({schoolSettings.signatories.headOfDepartment})</div>
            <div className="font-semibold">หัวหน้าแผนกวิชา</div>
          </div>
          <div>
            <div>ลงชื่อ..............................................</div>
            <div className="mt-1">({schoolSettings.signatories.headOfCurriculum})</div>
            <div className="font-semibold">หัวหน้างานพัฒนาหลักสูตรฯ</div>
          </div>
          <div>
            <div>ลงชื่อ..............................................</div>
            <div className="mt-1">({schoolSettings.signatories.deputyAcademic})</div>
            <div className="font-semibold">รองผู้อำนวยการฝ่ายวิชาการ</div>
          </div>
          <div>
            <div>ลงชื่อ..............................................</div>
            <div className="mt-1">({schoolSettings.signatories.director})</div>
            <div className="font-semibold">ผู้อำนวยการ</div>
          </div>
        </div>
      </div>
    </div>
  );
}
