import { DAY_META, defaultSplitForHours } from '../data/seedData';
import { getTeacherWorkloadBounds } from '../services/firestoreService';
import {
  DayKey,
  Room,
  SchedulingConfig,
  StudyGroup,
  Subject,
  Teacher,
  TeachingAssignment,
  TimetableSlot,
  UnscheduledItem,
} from '../types';

export interface SolverInput {
  config: SchedulingConfig;
  teachers: Teacher[];
  subjects: Subject[];
  studyGroups: StudyGroup[];
  rooms: Room[];
  assignments: TeachingAssignment[];
  lockedSlots?: TimetableSlot[];
}

export interface SolverResult {
  slots: TimetableSlot[];
  score: number;
  hardViolations: string[];
  softViolations: string[];
  unscheduled: UnscheduledItem[];
}

interface CourseBlock {
  uid: string;
  assignment: TeachingAssignment;
  subject: Subject;
  duration: number;
  blockIndex: number;
}

interface CandidatePlacement {
  day: DayKey;
  startPeriod: number;
  roomId: string;
  penalty: number;
  hitsUnavailable: boolean;
}

function getNormalizedSplit(assignment: TeachingAssignment, subject?: Subject): number[] {
  const raw =
    assignment.splitPattern && assignment.splitPattern.length > 0
      ? assignment.splitPattern
      : subject?.splitPattern && subject.splitPattern.length > 0
        ? subject.splitPattern
        : defaultSplitForHours(assignment.hoursPerWeek);

  const sum = raw.reduce((a, b) => a + b, 0);
  if (sum === assignment.hoursPerWeek && raw.every((n) => n > 0)) {
    return raw;
  }
  return defaultSplitForHours(assignment.hoursPerWeek);
}

function isReserved(config: SchedulingConfig, day: DayKey, period: number): boolean {
  return config.reservedSlots.some((r) => r.day === day && r.period === period);
}

function getStudentCount(groupIds: string[], groupMap: Map<string, StudyGroup>): number {
  return groupIds.reduce((sum, gid) => sum + (groupMap.get(gid)?.studentCount ?? 25), 0);
}

function getCandidateRooms(
  assignment: TeachingAssignment,
  subject: Subject,
  rooms: Room[],
  groupMap: Map<string, StudyGroup>,
): Room[] {
  if (assignment.preferredRoomId) {
    const pref = rooms.find((r) => r.id === assignment.preferredRoomId);
    if (pref) return [pref];
  }

  const totalStudents = getStudentCount(assignment.groupIds, groupMap);
  const req = subject.requiredRoomType;

  const scored = rooms
    .filter((r) => {
      if (req === 'enterprise') return r.roomType === 'enterprise';
      return r.roomType !== 'enterprise';
    })
    .map((r) => {
      let rank = 0;
      if (req !== 'any' && r.roomType !== req) rank += 20;
      if (r.capacity < totalStudents) rank += 10;
      rank += Math.abs(r.capacity - totalStudents) * 0.01;
      return { room: r, rank };
    })
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.room);

  return scored.length > 0 ? scored : rooms;
}

class OccupancyTracker {
  private teacherBusy = new Set<string>();
  private groupBusy = new Set<string>();
  private roomBusy = new Set<string>();
  private assignmentDays = new Map<string, Set<DayKey>>();
  private groupDayPeriods = new Map<string, Set<number>>();

  constructor(private roomMap: Map<string, Room>) {}

  private k(id: string, day: DayKey, period: number): string {
    return `${id}::${day}::${period}`;
  }

  private gd(groupId: string, day: DayKey): string {
    return `${groupId}::${day}`;
  }

  canPlace(
    day: DayKey,
    startPeriod: number,
    duration: number,
    teacherId: string | undefined,
    groupIds: string[],
    roomId: string | undefined,
    config: SchedulingConfig,
  ): boolean {
    const periodSet = new Set(config.periods.map((p) => p.index));
    const room = roomId ? this.roomMap.get(roomId) : undefined;
    const checkRoom = Boolean(roomId && (!room || !room.allowMultipleClasses));

    for (let offset = 0; offset < duration; offset++) {
      const p = startPeriod + offset;
      if (!periodSet.has(p)) return false;
      if (isReserved(config, day, p)) return false;
      if (teacherId && this.teacherBusy.has(this.k(teacherId, day, p))) return false;
      for (const gid of groupIds) {
        if (this.groupBusy.has(this.k(gid, day, p))) return false;
      }
      if (checkRoom && roomId && this.roomBusy.has(this.k(roomId, day, p))) return false;
    }

    if (config.lunchBreakEnabled && config.lunchBreakPeriodOptions.length > 0) {
      const newPeriods = new Set<number>();
      for (let offset = 0; offset < duration; offset++) {
        newPeriods.add(startPeriod + offset);
      }

      for (const gid of groupIds) {
        const occupied = this.groupDayPeriods.get(this.gd(gid, day)) ?? new Set<number>();
        const hasFreeLunch = config.lunchBreakPeriodOptions.some(
          (lp) => !occupied.has(lp) && !newPeriods.has(lp) && !isReserved(config, day, lp),
        );
        if (!hasFreeLunch) return false;
      }
    }

    return true;
  }

  addSlot(slot: TimetableSlot): void {
    if (slot.kind === 'activity') return;
    for (let offset = 0; offset < slot.duration; offset++) {
      const p = slot.startPeriod + offset;
      if (slot.teacherId) this.teacherBusy.add(this.k(slot.teacherId, slot.day, p));
      for (const gid of slot.groupIds) {
        this.groupBusy.add(this.k(gid, slot.day, p));
        const key = this.gd(gid, slot.day);
        if (!this.groupDayPeriods.has(key)) this.groupDayPeriods.set(key, new Set());
        this.groupDayPeriods.get(key)!.add(p);
      }
      if (slot.roomId) {
        const room = this.roomMap.get(slot.roomId);
        if (!room || !room.allowMultipleClasses) {
          this.roomBusy.add(this.k(slot.roomId, slot.day, p));
        }
      }
    }
    if (slot.assignmentId) {
      if (!this.assignmentDays.has(slot.assignmentId)) {
        this.assignmentDays.set(slot.assignmentId, new Set());
      }
      this.assignmentDays.get(slot.assignmentId)!.add(slot.day);
    }
  }

  hasAssignmentOnDay(assignmentId: string, day: DayKey): boolean {
    return this.assignmentDays.get(assignmentId)?.has(day) ?? false;
  }

  getGroupDayPeriods(groupId: string, day: DayKey): Set<number> {
    return this.groupDayPeriods.get(this.gd(groupId, day)) ?? new Set();
  }
}

function scorePlacement(
  block: CourseBlock,
  day: DayKey,
  startPeriod: number,
  room: Room,
  tracker: OccupancyTracker,
  teacher: Teacher | undefined,
  homeroomTargets: Array<{ teacherId: string; groupId: string; day: DayKey; period: number }>,
  config: SchedulingConfig,
): { penalty: number; hitsUnavailable: boolean } {
  let penalty = 0;
  let hitsUnavailable = false;

  // Teacher unavailable soft constraint
  if (teacher && teacher.unavailableSlots.length > 0) {
    for (let o = 0; o < block.duration; o++) {
      const p = startPeriod + o;
      if (teacher.unavailableSlots.some((u) => u.day === day && u.period === p)) {
        hitsUnavailable = true;
        penalty += config.softWeights.teacherUnavailable;
      }
    }
  }

  // Avoid occupying preferred Homeroom slots of this teacher or groups
  for (const hr of homeroomTargets) {
    if (hr.day !== day) continue;
    const endP = startPeriod + block.duration - 1;
    if (hr.period < startPeriod || hr.period > endP) continue;
    if (hr.teacherId === block.assignment.teacherId || block.assignment.groupIds.includes(hr.groupId)) {
      penalty += config.softWeights.homeroom;
    }
  }

  // Spread blocks of the same assignment onto different days
  if (tracker.hasAssignmentOnDay(block.assignment.id, day)) {
    penalty += config.softWeights.blockSpread;
  }

  // Minimize gaps for student groups
  if (config.softWeights.minimizeGaps > 0) {
    for (const gid of block.assignment.groupIds) {
      const existing = tracker.getGroupDayPeriods(gid, day);
      if (existing.size > 0) {
        let minP = startPeriod;
        let maxP = startPeriod + block.duration - 1;
        for (const p of existing) {
          if (p < minP) minP = p;
          if (p > maxP) maxP = p;
        }
        const span = maxP - minP + 1;
        const filled = existing.size + block.duration;
        const gaps = Math.max(0, span - filled - 1); // tolerate 1 lunch break gap
        penalty += gaps * config.softWeights.minimizeGaps;
      }
    }
  }

  // Slight preference against crossing lunch if avoidable
  if (config.lunchBreakEnabled && config.lunchBreakPeriodOptions.length >= 2) {
    const lunch = config.lunchBreakPeriodOptions;
    const minL = Math.min(...lunch);
    const maxL = Math.max(...lunch);
    const endP = startPeriod + block.duration - 1;
    if (startPeriod <= minL && endP >= maxL) {
      penalty += 5;
    }
  }

  // Slight preference for earlier daytime periods (periods 1-9) over evening (10-11)
  if (startPeriod + block.duration - 1 >= 10) {
    penalty += 3;
  }

  // Prefer matching room type
  if (block.subject.requiredRoomType !== 'any' && room.roomType !== block.subject.requiredRoomType) {
    penalty += 15;
  }

  return { penalty, hitsUnavailable };
}

function getAllValidPlacements(
  block: CourseBlock,
  tracker: OccupancyTracker,
  teacherMap: Map<string, Teacher>,
  roomMap: Map<string, Room>,
  groupMap: Map<string, StudyGroup>,
  rooms: Room[],
  homeroomTargets: Array<{ teacherId: string; groupId: string; day: DayKey; period: number }>,
  config: SchedulingConfig,
): CandidatePlacement[] {
  const teacher = teacherMap.get(block.assignment.teacherId);
  const candidateRooms = getCandidateRooms(block.assignment, block.subject, rooms, groupMap);
  const placements: CandidatePlacement[] = [];

  for (const day of config.activeDays) {
    for (const p of config.periods) {
      // Pick the highest-ranked valid room for this (day, startPeriod) to keep search fast
      for (const room of candidateRooms) {
        if (
          tracker.canPlace(
            day,
            p.index,
            block.duration,
            block.assignment.teacherId,
            block.assignment.groupIds,
            room.id,
            config,
          )
        ) {
          const { penalty, hitsUnavailable } = scorePlacement(
            block,
            day,
            p.index,
            room,
            tracker,
            teacher,
            homeroomTargets,
            config,
          );
          placements.push({
            day,
            startPeriod: p.index,
            roomId: room.id,
            penalty,
            hitsUnavailable,
          });
          break;
        }
      }
    }
  }

  // Keep roomMap referenced cleanly
  void roomMap;

  return placements.sort((a, b) => a.penalty - b.penalty);
}

export function validateTimetable(
  slots: TimetableSlot[],
  input: Omit<SolverInput, 'lockedSlots'>,
): {
  hardViolations: string[];
  softViolations: string[];
  score: number;
  teacherHours: Record<string, number>;
} {
  const { config, teachers, subjects, studyGroups, rooms, assignments } = input;
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const groupMap = new Map(studyGroups.map((g) => [g.id, g]));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const hardViolations: string[] = [];
  const softViolations: string[] = [];
  let penaltyScore = 0;

  const teacherBusy = new Map<string, TimetableSlot>();
  const groupBusy = new Map<string, TimetableSlot>();
  const roomBusy = new Map<string, TimetableSlot>();
  const groupDayPeriods = new Map<string, Set<number>>();
  const teacherHours: Record<string, number> = {};
  const assignmentScheduledHours: Record<string, number> = {};

  const validPeriodSet = new Set(config.periods.map((p) => p.index));
  const activeDaySet = new Set(config.activeDays);

  for (const slot of slots) {
    if (slot.kind === 'activity') continue;

    if (!activeDaySet.has(slot.day)) {
      hardViolations.push(`คาบ ${slot.subjectCode || slot.kind} อยู่ในวันที่ไม่ได้เปิดสอน (${DAY_META[slot.day].full})`);
    }

    if (slot.kind === 'course' && slot.teacherId) {
      teacherHours[slot.teacherId] = (teacherHours[slot.teacherId] ?? 0) + slot.duration;
    }
    if (slot.assignmentId) {
      assignmentScheduledHours[slot.assignmentId] =
        (assignmentScheduledHours[slot.assignmentId] ?? 0) + slot.duration;
    }

    const teacher = slot.teacherId ? teacherMap.get(slot.teacherId) : undefined;
    const room = slot.roomId ? roomMap.get(slot.roomId) : undefined;

    for (let o = 0; o < slot.duration; o++) {
      const p = slot.startPeriod + o;
      if (!validPeriodSet.has(p)) {
        hardViolations.push(`คาบ ${slot.subjectCode || slot.kind} เกินจำนวนคาบที่กำหนด (${DAY_META[slot.day].short} คาบ ${p})`);
        continue;
      }

      if (isReserved(config, slot.day, p)) {
        hardViolations.push(
          `${slot.subjectCode || slot.kind} ทับช่วงเวลาที่สงวนไว้ (${DAY_META[slot.day].full} คาบ ${p})`,
        );
      }

      if (slot.teacherId) {
        const tk = `${slot.teacherId}::${slot.day}::${p}`;
        const prev = teacherBusy.get(tk);
        if (prev && prev.id !== slot.id) {
          hardViolations.push(
            `ครูสอนชนกัน: ${teacher?.name ?? slot.teacherId} (${DAY_META[slot.day].short} คาบ ${p})`,
          );
        } else {
          teacherBusy.set(tk, slot);
        }

        if (teacher?.unavailableSlots.some((u) => u.day === slot.day && u.period === p)) {
          softViolations.push(
            `ครูไม่สะดวกสอน: ${teacher.name} (${DAY_META[slot.day].short} คาบ ${p})`,
          );
          penaltyScore += config.softWeights.teacherUnavailable;
        }
      }

      for (const gid of slot.groupIds) {
        const gk = `${gid}::${slot.day}::${p}`;
        const prevG = groupBusy.get(gk);
        if (prevG && prevG.id !== slot.id) {
          hardViolations.push(
            `กลุ่มเรียนชนกัน: ${groupMap.get(gid)?.shortName ?? gid} (${DAY_META[slot.day].short} คาบ ${p})`,
          );
        } else {
          groupBusy.set(gk, slot);
        }

        const gd = `${gid}::${slot.day}`;
        if (!groupDayPeriods.has(gd)) groupDayPeriods.set(gd, new Set());
        groupDayPeriods.get(gd)!.add(p);
      }

      if (slot.roomId && (!room || !room.allowMultipleClasses)) {
        const rk = `${slot.roomId}::${slot.day}::${p}`;
        const prevR = roomBusy.get(rk);
        if (prevR && prevR.id !== slot.id) {
          hardViolations.push(
            `ห้องเรียนชนกัน: ${room?.code ?? slot.roomId} (${DAY_META[slot.day].short} คาบ ${p})`,
          );
        } else {
          roomBusy.set(rk, slot);
        }
      }
    }
  }

  // Lunch break check
  if (config.lunchBreakEnabled && config.lunchBreakPeriodOptions.length > 0) {
    for (const group of studyGroups) {
      for (const day of config.activeDays) {
        const occupied = groupDayPeriods.get(`${group.id}::${day}`);
        if (!occupied || occupied.size === 0) continue;
        const hasFreeLunch = config.lunchBreakPeriodOptions.some(
          (lp) => !occupied.has(lp) && !isReserved(config, day, lp),
        );
        if (!hasFreeLunch) {
          hardViolations.push(
            `กลุ่ม ${group.shortName} ไม่มีคาบพักกลางวัน (คาบ ${config.lunchBreakPeriodOptions.join(' หรือ ')}) ใน${DAY_META[day].full}`,
          );
        }
      }
    }
  }

  // Assignment completeness check
  for (const asg of assignments) {
    const scheduled = assignmentScheduledHours[asg.id] ?? 0;
    if (scheduled < asg.hoursPerWeek) {
      const sub = subjectMap.get(asg.subjectId);
      hardViolations.push(
        `วิชา ${sub?.code ?? asg.subjectId} จัดลงตารางได้ ${scheduled}/${asg.hoursPerWeek} คาบ`,
      );
    }
  }

  // Teacher workload bounds check
  for (const teacher of teachers) {
    const hours = teacherHours[teacher.id] ?? 0;
    if (hours === 0) continue; // skip unassigned teachers in partial terms
    const bounds = getTeacherWorkloadBounds(teacher, config);
    if (hours < bounds.min || hours > bounds.max) {
      const msg = `ภาระสอน ${teacher.name} อยู่ที่ ${hours} คาบ/สัปดาห์ (เกณฑ์ ${bounds.min}–${bounds.max} คาบ)`;
      if (config.enforceTeacherWorkloadBounds) {
        hardViolations.push(msg);
      } else {
        softViolations.push(msg);
      }
    }
  }

  // Homeroom check
  for (const teacher of teachers) {
    if (!teacher.homeroom?.enabled || !teacher.homeroom.groupId) continue;
    const hrSlot = slots.find((s) => s.kind === 'homeroom' && s.teacherId === teacher.id);
    const gName = groupMap.get(teacher.homeroom.groupId)?.shortName ?? teacher.homeroom.groupId;
    if (!hrSlot) {
      softViolations.push(`ไม่สามารถจัดคาบ Homeroom ให้ ${teacher.name} (${gName}) ได้`);
      penaltyScore += config.softWeights.homeroom;
    } else if (
      (teacher.homeroom.preferredDay && hrSlot.day !== teacher.homeroom.preferredDay) ||
      (teacher.homeroom.preferredPeriod && hrSlot.startPeriod !== teacher.homeroom.preferredPeriod)
    ) {
      softViolations.push(
        `คาบ Homeroom ของ ${teacher.name} (${gName}) ถูกจัดไปที่ ${DAY_META[hrSlot.day].short} คาบ ${hrSlot.startPeriod} แทนเวลาที่ระบุ`,
      );
      penaltyScore += Math.round(config.softWeights.homeroom / 2);
    }
  }

  const score = Math.max(0, 1000 - penaltyScore - hardViolations.length * 500);
  return { hardViolations, softViolations, score, teacherHours };
}

export function generateTimetable(input: SolverInput): SolverResult {
  const { config, teachers, subjects, studyGroups, rooms, assignments, lockedSlots = [] } = input;

  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const groupMap = new Map(studyGroups.map((g) => [g.id, g]));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  // Account for locked course hours per assignment
  const lockedHoursByAssignment = new Map<string, number>();
  for (const ls of lockedSlots) {
    if (ls.kind === 'course' && ls.assignmentId) {
      lockedHoursByAssignment.set(
        ls.assignmentId,
        (lockedHoursByAssignment.get(ls.assignmentId) ?? 0) + ls.duration,
      );
    }
  }

  const blocks: CourseBlock[] = [];
  for (const asg of assignments) {
    const subject = subjectMap.get(asg.subjectId);
    if (!subject) continue;
    const lockedHrs = lockedHoursByAssignment.get(asg.id) ?? 0;
    const remaining = Math.max(0, asg.hoursPerWeek - lockedHrs);
    if (remaining === 0) continue;

    const split =
      lockedHrs === 0 ? getNormalizedSplit(asg, subject) : defaultSplitForHours(remaining);

    split.forEach((duration, idx) => {
      blocks.push({
        uid: `${asg.id}__b${idx}`,
        assignment: asg,
        subject,
        duration,
        blockIndex: idx,
      });
    });
  }

  const homeroomTargets = teachers
    .filter((t) => t.homeroom?.enabled && t.homeroom.groupId && t.homeroom.preferredDay && t.homeroom.preferredPeriod)
    .map((t) => ({
      teacherId: t.id,
      groupId: t.homeroom!.groupId,
      day: t.homeroom!.preferredDay!,
      period: t.homeroom!.preferredPeriod!,
    }));

  let bestResult: {
    slots: TimetableSlot[];
    unscheduled: UnscheduledItem[];
    penalty: number;
  } | null = null;

  const ATTEMPTS = 4;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const tracker = new OccupancyTracker(roomMap);
    const placedSlots: TimetableSlot[] = lockedSlots.map((s) => ({ ...s, locked: true }));
    for (const ls of placedSlots) {
      tracker.addSlot(ls);
    }

    const remaining = [...blocks];
    const unscheduled: UnscheduledItem[] = [];
    let totalPenalty = 0;

    while (remaining.length > 0) {
      // MRV selection: pick block with fewest valid candidates (break ties by largest duration + merged groups)
      let chosenIdx = 0;
      let chosenCandidates: CandidatePlacement[] = [];
      let minCount = Number.POSITIVE_INFINITY;

      for (let i = 0; i < remaining.length; i++) {
        const b = remaining[i];
        const cands = getAllValidPlacements(
          b,
          tracker,
          teacherMap,
          roomMap,
          groupMap,
          rooms,
          homeroomTargets,
          config,
        );
        // Slightly prioritize larger blocks and merged groups on tie
        const effectiveCount = cands.length - b.duration * 0.05 - (b.assignment.isMergedGroup ? 0.1 : 0);
        if (effectiveCount < minCount) {
          minCount = effectiveCount;
          chosenIdx = i;
          chosenCandidates = cands;
          if (cands.length === 0) break;
        }
      }

      const [block] = remaining.splice(chosenIdx, 1);

      if (chosenCandidates.length === 0) {
        unscheduled.push({
          assignmentId: block.assignment.id,
          label: `${block.subject.code} ${block.subject.name} (${block.duration} คาบ)`,
          duration: block.duration,
          reason: 'ไม่มีช่วงเวลาและห้องเรียนที่ว่างตรงกันโดยไม่ชนเงื่อนไขบังคับ',
        });
        totalPenalty += 10000;
        continue;
      }

      // On attempt > 0, introduce slight randomness among top-3 near-equal candidates
      const topPool = chosenCandidates.filter(
        (c) => c.penalty <= chosenCandidates[0].penalty + (attempt === 0 ? 0 : 12),
      );
      const pickIdx = attempt === 0 ? 0 : Math.floor(Math.random() * Math.min(3, topPool.length));
      const chosen = topPool[pickIdx] ?? chosenCandidates[0];

      const newSlot: TimetableSlot = {
        id: `slot-${block.uid}-${attempt}`,
        kind: 'course',
        assignmentId: block.assignment.id,
        subjectId: block.subject.id,
        subjectCode: block.subject.code,
        subjectName: block.subject.name,
        teacherId: block.assignment.teacherId,
        groupIds: [...block.assignment.groupIds],
        roomId: chosen.roomId,
        day: chosen.day,
        startPeriod: chosen.startPeriod,
        duration: block.duration,
        locked: false,
        note: block.assignment.note,
      };

      tracker.addSlot(newSlot);
      placedSlots.push(newSlot);
      totalPenalty += chosen.penalty;
    }

    // Place Homeroom slots (Soft Constraint)
    for (const teacher of teachers) {
      if (!teacher.homeroom?.enabled || !teacher.homeroom.groupId) continue;
      const alreadyLockedHr = placedSlots.some(
        (s) => s.kind === 'homeroom' && s.teacherId === teacher.id,
      );
      if (alreadyLockedHr) continue;

      const duration = Math.max(1, teacher.homeroom.duration || 1);
      const gid = teacher.homeroom.groupId;
      const theoryRoom = rooms.find((r) => r.roomType === 'theory') ?? rooms[0];

      const trySlot = (day: DayKey, period: number): boolean => {
        if (!tracker.canPlace(day, period, duration, teacher.id, [gid], theoryRoom?.id, config)) {
          return false;
        }
        const hrSlot: TimetableSlot = {
          id: `hr-${teacher.id}-${gid}`,
          kind: 'homeroom',
          subjectCode: 'Homeroom',
          subjectName: 'กิจกรรมโฮมรูม',
          teacherId: teacher.id,
          groupIds: [gid],
          roomId: theoryRoom?.id,
          day,
          startPeriod: period,
          duration,
        };
        tracker.addSlot(hrSlot);
        placedSlots.push(hrSlot);
        return true;
      };

      let placedHr = false;
      if (teacher.homeroom.preferredDay && teacher.homeroom.preferredPeriod) {
        placedHr = trySlot(teacher.homeroom.preferredDay, teacher.homeroom.preferredPeriod);
      }

      if (!placedHr) {
        // Search best valid slot avoiding teacher unavailable times first
        const hrCandidates: { day: DayKey; period: number; pen: number }[] = [];
        for (const day of config.activeDays) {
          for (const p of config.periods) {
            if (tracker.canPlace(day, p.index, duration, teacher.id, [gid], theoryRoom?.id, config)) {
              const unavail = teacher.unavailableSlots.some((u) => u.day === day && u.period === p.index);
              hrCandidates.push({
                day,
                period: p.index,
                pen: (unavail ? config.softWeights.teacherUnavailable : 0) + p.index,
              });
            }
          }
        }
        hrCandidates.sort((a, b) => a.pen - b.pen);
        if (hrCandidates.length > 0) {
          trySlot(hrCandidates[0].day, hrCandidates[0].period);
        }
      }
    }

    if (
      !bestResult ||
      unscheduled.length < bestResult.unscheduled.length ||
      (unscheduled.length === bestResult.unscheduled.length && totalPenalty < bestResult.penalty)
    ) {
      bestResult = { slots: placedSlots, unscheduled, penalty: totalPenalty };
    }

    if (unscheduled.length === 0 && totalPenalty === 0) break;
  }

  const finalSlots = bestResult?.slots ?? [];
  const finalUnscheduled = bestResult?.unscheduled ?? [];
  const validation = validateTimetable(finalSlots, {
    config,
    teachers,
    subjects,
    studyGroups,
    rooms,
    assignments,
  });

  return {
    slots: finalSlots,
    score: validation.score,
    hardViolations: validation.hardViolations,
    softViolations: validation.softViolations,
    unscheduled: finalUnscheduled,
  };
}
