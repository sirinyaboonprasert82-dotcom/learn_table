import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SCHEDULING_CONFIG,
  SEED_ASSIGNMENTS,
  SEED_ROOMS,
  SEED_STUDY_GROUPS,
  SEED_SUBJECTS,
  SEED_TEACHERS,
} from '../data/seedData';
import { generateTimetable, validateTimetable } from './timetableSolver';

describe('timetableSolver', () => {
  it('schedules all seed assignments without hard constraint violations', () => {
    const result = generateTimetable({
      config: {
        ...DEFAULT_SCHEDULING_CONFIG,
        enforceTeacherWorkloadBounds: false,
      },
      teachers: SEED_TEACHERS,
      subjects: SEED_SUBJECTS,
      studyGroups: SEED_STUDY_GROUPS,
      rooms: SEED_ROOMS,
      assignments: SEED_ASSIGNMENTS,
    });

    expect(result.unscheduled).toHaveLength(0);
    expect(result.hardViolations).toHaveLength(0);

    // Wednesday periods 8 and 9 must remain free of course/homeroom slots
    const wedActivityCollisions = result.slots.filter(
      (s) =>
        s.day === 'wed' &&
        Array.from({ length: s.duration }, (_, i) => s.startPeriod + i).some((p) => p === 8 || p === 9),
    );
    expect(wedActivityCollisions).toHaveLength(0);
  });

  it('respects teacher unavailable slots and homeroom soft constraints when feasible', () => {
    const customTeachers = SEED_TEACHERS.map((t) => {
      if (t.id === '901001') {
        return {
          ...t,
          unavailableSlots: [{ day: 'mon' as const, period: 1 }, { day: 'mon' as const, period: 2 }],
          homeroom: {
            enabled: true,
            groupId: '692190101',
            preferredDay: 'tue' as const,
            preferredPeriod: 1,
            duration: 1,
          },
        };
      }
      return t;
    });

    const result = generateTimetable({
      config: { ...DEFAULT_SCHEDULING_CONFIG, enforceTeacherWorkloadBounds: false },
      teachers: customTeachers,
      subjects: SEED_SUBJECTS,
      studyGroups: SEED_STUDY_GROUPS,
      rooms: SEED_ROOMS,
      assignments: SEED_ASSIGNMENTS,
    });

    expect(result.unscheduled).toHaveLength(0);
    expect(result.hardViolations).toHaveLength(0);

    const t1Slots = result.slots.filter((s) => s.teacherId === '901001');
    const hitsMon1or2 = t1Slots.some(
      (s) => s.day === 'mon' && (s.startPeriod === 1 || s.startPeriod === 2),
    );
    expect(hitsMon1or2).toBe(false);

    const hrSlot = t1Slots.find((s) => s.kind === 'homeroom');
    expect(hrSlot).toBeDefined();
    expect(hrSlot?.day).toBe('tue');
    expect(hrSlot?.startPeriod).toBe(1);
  });

  it('detects lunch break violations in validateTimetable', () => {
    const badSlots = [
      {
        id: 's1',
        kind: 'course' as const,
        assignmentId: 'asg-v1-1',
        subjectId: '20001-1004',
        subjectCode: '20001-1004',
        subjectName: 'กฎหมายแรงงาน',
        teacherId: '901001',
        groupIds: ['692190101'],
        roomId: 'room-it1',
        day: 'mon' as const,
        startPeriod: 4,
        duration: 2,
      },
    ];

    const v = validateTimetable(badSlots, {
      config: { ...DEFAULT_SCHEDULING_CONFIG, enforceTeacherWorkloadBounds: false },
      teachers: SEED_TEACHERS.slice(0, 1),
      subjects: SEED_SUBJECTS.slice(0, 1),
      studyGroups: SEED_STUDY_GROUPS.slice(0, 1),
      rooms: SEED_ROOMS,
      assignments: [],
    });

    expect(v.hardViolations.some((msg) => msg.includes('พักกลางวัน'))).toBe(true);
  });
});
