import React, { createContext, useContext, useState, useMemo, useEffect, useRef } from 'react';
import { readDemoValue, writeDemoValue } from '../lib/demoPersistence';
import { supabase } from '../lib/supabase';
import {
  BranchCode,
  Branch,
  Teacher,
  TeacherAttendance,
  SubstitutionRequest,
  DailyAcademicReport,
  ClassroomObservation,
  CoachingPlan,
  TrainingAcademySession,
  SyllabusProgress,
  StudentIntervention,
  SupportSession,
  RRRSession,
  PTMRecord,
  ParentCommunication,
  ParentConcern,
  LeadershipActionItem,
} from '../types/baos';
import {
  BRANCHES,
  INITIAL_TEACHERS,
  INITIAL_TEACHER_ATTENDANCE,
  INITIAL_SUBSTITUTIONS,
  INITIAL_DAILY_REPORTS,
  INITIAL_OBSERVATIONS,
  INITIAL_COACHING_PLANS,
  INITIAL_TRAINING_ACADEMY,
  INITIAL_SYLLABUS_PROGRESS,
  INITIAL_STUDENT_INTERVENTIONS,
  INITIAL_SUPPORT_SESSIONS,
  INITIAL_RRR_SESSIONS,
  INITIAL_PTM_RECORDS,
  INITIAL_PARENT_COMMUNICATIONS,
  INITIAL_PARENT_CONCERNS,
  INITIAL_ACTION_ITEMS,
  INITIAL_RECENT_ACTIVITIES,
  computeEvaluationsForRequest,
} from '../data/baosSampleData';

interface SchoolContextType {
  // Configuration
  academicYear: string;
  setAcademicYear: (year: string) => void;
  term: 'Term 1' | 'Term 2';
  setTerm: (term: 'Term 1' | 'Term 2') => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  currentBranch: BranchCode | 'ALL';
  setCurrentBranch: (branch: BranchCode | 'ALL') => void;

  // Datasets
  branches: Branch[];
  teachers: Teacher[];
  teacherAttendance: TeacherAttendance[];
  substitutionRequests: SubstitutionRequest[];
  dailyAcademicReports: DailyAcademicReport[];
  classroomObservations: ClassroomObservation[];
  coachingPlans: CoachingPlan[];
  trainingAcademySessions: TrainingAcademySession[];
  syllabusProgress: SyllabusProgress[];
  studentInterventions: StudentIntervention[];
  supportSessions: SupportSession[];
  rrrSessions: RRRSession[];
  ptmRecords: PTMRecord[];
  parentCommunications: ParentCommunication[];
  parentConcerns: ParentConcern[];
  leadershipActionItems: LeadershipActionItem[];
  recentActivities: typeof INITIAL_RECENT_ACTIVITIES;

  // Actions
  addTeacher: (teacher: Teacher) => void;
  updateTeacher: (teacher: Teacher) => void;
  deleteTeacher: (teacherId: string) => boolean;
  updateTeacherAttendance: (recordId: string, status: TeacherAttendance['status']) => void;
  markAllTeachersPresent: () => void;
  assignSubstitute: (requestId: string, teacherId: string, teacherName: string, ruleTier: string) => void;
  approveSubstitution: (requestId: string) => void;
  publishSubstitutionPlan: (branch: BranchCode, date: string) => void;
  completeSubstitution: (requestId: string, completedBy: string) => void;
  resolveUncoveredSubstitution: (requestId: string, note: string) => void;
  generateSubstitutionRequests: (date: string, branch: BranchCode | 'ALL') => number;
  submitDAR: (dar: DailyAcademicReport) => void;
  addObservation: (obs: ClassroomObservation) => void;
  addCoachingPlan: (plan: CoachingPlan) => void;
  addIntervention: (intervention: StudentIntervention) => void;
  resolveParentConcern: (ticketId: string, resolution: string) => void;
  toggleLeadershipAction: (actionId: string) => void;
  addLeadershipAction: (action: LeadershipActionItem) => void;
  addParentCommunication: (comm: ParentCommunication) => void;
  updateSyllabusChapters: (id: string, delta: number, lastLessonLogged?: string) => void;
  addPTMRecord: (record: PTMRecord) => void;
  togglePTMStatus: (id: string) => void;
}

interface PersistedStateOptions<T> {
  key: string;
  demoInitialValue: T;
  liveInitialValue: T;
  isLiveMode: boolean;
  initialRemoteState?: Record<string, unknown>;
  userId?: string | null;
}

function useWorkspaceState<T>({
  key,
  demoInitialValue,
  liveInitialValue,
  isLiveMode,
  initialRemoteState,
  userId,
}: PersistedStateOptions<T>) {
  const [state, setState] = useState<T>(() => {
    if (isLiveMode) {
      if (initialRemoteState && key in initialRemoteState) {
        return initialRemoteState[key] as T;
      }
      return liveInitialValue;
    }
    if (typeof window === 'undefined') return demoInitialValue;
    try {
      const stored = readDemoValue(window.localStorage, key, demoInitialValue);
      // Keep legacy demo data from removed campuses out of the active two-branch workspace.
      if (Array.isArray(stored)) {
        return stored.filter((item) => !item || typeof item !== 'object' ||
          !('branch' in item) || ((item as { branch?: string }).branch !== 'HBR' && (item as { branch?: string }).branch !== 'HUB')) as T;
      }
      if (key === 'currentBranch' && (stored === 'HBR' || stored === 'HUB')) return 'ALL' as T;
      return stored;
    } catch { return demoInitialValue; }
  });

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isLiveMode) {
      if (isFirstRender.current) {
        isFirstRender.current = false;
        return;
      }
      if (!supabase) return;
      supabase
        .from('bsaos_workspace_state')
        .upsert(
          {
            state_key: key,
            payload: state,
            updated_by: userId ?? null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'state_key' }
        )
        .then(({ error }) => {
          if (error) console.error(`Failed to persist "${key}" to Supabase:`, error.message);
        });
      return;
    }
    if (typeof window === 'undefined') return;
    try { writeDemoValue(window.localStorage, key, state); }
    catch { /* Browser storage may be disabled; keep the current session usable. */ }
  }, [key, state, isLiveMode, userId]);

  return [state, setState] as const;
}

const SchoolContext = createContext<SchoolContextType | undefined>(undefined);

interface SchoolProviderProps {
  children: React.ReactNode;
  isLiveMode?: boolean;
  initialRemoteState?: Record<string, unknown>;
  userId?: string | null;
}

export const SchoolProvider: React.FC<SchoolProviderProps> = ({
  children,
  isLiveMode = false,
  initialRemoteState,
  userId = null,
}) => {
  const opts = { isLiveMode, initialRemoteState, userId };
  const todayIso = new Date().toISOString().slice(0, 10);

  // 1. Configurable School Environment Parameters
  const [academicYear, setAcademicYear] = useWorkspaceState<string>({ ...opts, key: 'academicYear', demoInitialValue: '2026-2027', liveInitialValue: '2026-2027' });
  const [term, setTerm] = useWorkspaceState<'Term 1' | 'Term 2'>({ ...opts, key: 'term', demoInitialValue: 'Term 1', liveInitialValue: 'Term 1' });
  const [selectedDate, setSelectedDate] = useWorkspaceState<string>({ ...opts, key: 'selectedDate', demoInitialValue: '2026-10-16', liveInitialValue: todayIso });
  const [currentBranch, setCurrentBranch] = useWorkspaceState<BranchCode | 'ALL'>({ ...opts, key: 'currentBranch', demoInitialValue: 'ALL', liveInitialValue: 'ALL' });

  // 2. Central unified state (empty in live mode until real records are added, sample data in demo mode)
  const [branches] = useState<Branch[]>(BRANCHES);
  const [teachers, setTeachers] = useWorkspaceState<Teacher[]>({ ...opts, key: 'teachers', demoInitialValue: INITIAL_TEACHERS, liveInitialValue: [] });
  const [teacherAttendance, setTeacherAttendance] = useWorkspaceState<TeacherAttendance[]>({ ...opts, key: 'teacherAttendance', demoInitialValue: INITIAL_TEACHER_ATTENDANCE, liveInitialValue: [] });
  const [substitutionRequests, setSubstitutionRequests] = useWorkspaceState<SubstitutionRequest[]>({ ...opts, key: 'substitutionRequests', demoInitialValue: INITIAL_SUBSTITUTIONS, liveInitialValue: [] });
  const [dailyAcademicReports, setDailyAcademicReports] = useWorkspaceState<DailyAcademicReport[]>({ ...opts, key: 'dailyAcademicReports', demoInitialValue: INITIAL_DAILY_REPORTS, liveInitialValue: [] });
  const [classroomObservations, setClassroomObservations] = useWorkspaceState<ClassroomObservation[]>({ ...opts, key: 'classroomObservations', demoInitialValue: INITIAL_OBSERVATIONS, liveInitialValue: [] });
  const [coachingPlans, setCoachingPlans] = useWorkspaceState<CoachingPlan[]>({ ...opts, key: 'coachingPlans', demoInitialValue: INITIAL_COACHING_PLANS, liveInitialValue: [] });
  const [trainingAcademySessions] = useWorkspaceState<TrainingAcademySession[]>({ ...opts, key: 'trainingAcademySessions', demoInitialValue: INITIAL_TRAINING_ACADEMY, liveInitialValue: [] });
  const [syllabusProgress, setSyllabusProgress] = useWorkspaceState<SyllabusProgress[]>({ ...opts, key: 'syllabusProgress', demoInitialValue: INITIAL_SYLLABUS_PROGRESS, liveInitialValue: [] });
  const [studentInterventions, setStudentInterventions] = useWorkspaceState<StudentIntervention[]>({ ...opts, key: 'studentInterventions', demoInitialValue: INITIAL_STUDENT_INTERVENTIONS, liveInitialValue: [] });
  const [supportSessions] = useWorkspaceState<SupportSession[]>({ ...opts, key: 'supportSessions', demoInitialValue: INITIAL_SUPPORT_SESSIONS, liveInitialValue: [] });
  const [rrrSessions] = useWorkspaceState<RRRSession[]>({ ...opts, key: 'rrrSessions', demoInitialValue: INITIAL_RRR_SESSIONS, liveInitialValue: [] });
  const [ptmRecords, setPtmRecords] = useWorkspaceState<PTMRecord[]>({ ...opts, key: 'ptmRecords', demoInitialValue: INITIAL_PTM_RECORDS, liveInitialValue: [] });
  const [parentCommunications, setParentCommunications] = useWorkspaceState<ParentCommunication[]>({ ...opts, key: 'parentCommunications', demoInitialValue: INITIAL_PARENT_COMMUNICATIONS, liveInitialValue: [] });
  const [parentConcerns, setParentConcerns] = useWorkspaceState<ParentConcern[]>({ ...opts, key: 'parentConcerns', demoInitialValue: INITIAL_PARENT_CONCERNS, liveInitialValue: [] });
  const [leadershipActionItems, setLeadershipActionItems] = useWorkspaceState<LeadershipActionItem[]>({ ...opts, key: 'leadershipActionItems', demoInitialValue: INITIAL_ACTION_ITEMS, liveInitialValue: [] });
  const [recentActivities, setRecentActivities] = useWorkspaceState<typeof INITIAL_RECENT_ACTIVITIES>({ ...opts, key: 'recentActivities', demoInitialValue: INITIAL_RECENT_ACTIVITIES, liveInitialValue: [] });

  // Handlers
  const addTeacher = (teacher: Teacher) => {
    setTeachers((prev) => [teacher, ...prev]);
  };

  const updateTeacher = (teacher: Teacher) => {
    setTeachers((prev) => prev.map((item) => item.id === teacher.id ? teacher : item));
  };

  // Permanent deletion is allowed only when no historical or operational records depend on this employee.
  const deleteTeacher = (teacherId: string) => {
    const hasDependencies = teacherAttendance.some((r) => r.teacherId === teacherId) ||
      substitutionRequests.some((r) => r.absentTeacherId === teacherId || r.assignedSubstituteTeacherId === teacherId || r.evaluations.some((e) => e.teacherId === teacherId)) ||
      classroomObservations.some((r) => r.teacherId === teacherId) || coachingPlans.some((r) => r.teacherId === teacherId);
    if (hasDependencies) return false;
    setTeachers((prev) => prev.filter((item) => item.id !== teacherId));
    return true;
  };

  const updateTeacherAttendance = (recordId: string, status: TeacherAttendance['status']) => {
    setTeacherAttendance((prev) => {
      const updated = prev.map((item) => (item.id === recordId ? { ...item, status } : item));
      // Re-evaluate pending substitution requests based on updated attendance
      setSubstitutionRequests((prevReqs) =>
        prevReqs.map((req) => ({
          ...req,
          evaluations: computeEvaluationsForRequest(
            { period: req.period, gradeBracket: req.gradeBracket, subject: req.subject },
            teachers,
            updated
          ),
        }))
      );
      return updated;
    });
  };

  const markAllTeachersPresent = () => {
    // Bulk marking is scoped to the selected date and branch. Never fabricate a check-in time.
    setTeacherAttendance((prev) => {
      const updated = prev.map((item) => {
        if (item.date === selectedDate && (currentBranch === 'ALL' || item.branch === currentBranch)) {
          return { ...item, status: 'Present' as const };
        }
        return item;
      });
      // Re-evaluate pending substitutions
      setSubstitutionRequests((prevReqs) =>
        prevReqs.map((req) => ({
          ...req,
          evaluations: computeEvaluationsForRequest(
            { period: req.period, gradeBracket: req.gradeBracket, subject: req.subject },
            teachers,
            updated
          ),
        }))
      );
      return updated;
    });
  };

  const assignSubstitute = (requestId: string, teacherId: string, teacherName: string, ruleTier: string) => {
    setSubstitutionRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              assignedSubstituteTeacherId: teacherId,
              assignedSubstituteTeacherName: teacherName,
              assignedRuleTier: ruleTier,
              status: 'Pending Approval',
              approvalStatus: 'Pending Approval',
              crossBranchApprovalRequired: false,
              crossBranchApproved: false,
              updatedAt: new Date().toISOString(),
            }
          : r
      )
    );

    // Append to live activity log
    setRecentActivities((prev) => [
      {
        id: `act-log-${Date.now()}`,
        time: 'Just now',
        type: 'substitution',
        title: `Substitute Assigned: ${teacherName}`,
        description: `Rule verification passed (${ruleTier}). Assigned for Request #${requestId}.`,
        branch: currentBranch === 'ALL' ? 'JAY' : currentBranch,
      },
      ...prev,
    ]);
  };

  const approveSubstitution = (requestId: string) => {
    setSubstitutionRequests((prev) => prev.map((r) => {
      if (r.id !== requestId || !r.assignedSubstituteTeacherId || r.status !== 'Pending Approval') return r;
      if (r.crossBranchApprovalRequired && !r.crossBranchApproved) return r;
      return { ...r, status: 'Approved', approvalStatus: 'Approved', updatedAt: new Date().toISOString() };
    }));
  };

  const publishSubstitutionPlan = (branch: BranchCode, date: string) => {
    setSubstitutionRequests((prev) => prev.map((r) => {
      if (r.branch !== branch || r.date !== date || r.status !== 'Approved') return r;
      return { ...r, status: 'Published', publishedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    }));
  };

  const completeSubstitution = (requestId: string, completedBy: string) => {
    setSubstitutionRequests((prev) => prev.map((r) => r.id === requestId && r.status === 'Published'
      ? { ...r, status: 'Completed', completedAt: new Date().toISOString(), completedBy, updatedAt: new Date().toISOString() } : r));
  };

  const resolveUncoveredSubstitution = (requestId: string, note: string) => {
    const resolutionNote = note.trim();
    if (!resolutionNote) return;
    setSubstitutionRequests((prev) => prev.map((r) => r.id === requestId && !r.assignedSubstituteTeacherId
      ? { ...r, status: 'Free Period Approved', resolutionNote, updatedAt: new Date().toISOString() } : r));
  };

  const generateSubstitutionRequests = (date: string, branch: BranchCode | 'ALL') => {
    const dayName = new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' });
    const unavailableStatuses: TeacherAttendance['status'][] = ['Absent', 'Approved Leave'];
    const records = teacherAttendance.filter((a) => a.date === date && (branch === 'ALL' || a.branch === branch) && unavailableStatuses.includes(a.status));
    const additions: SubstitutionRequest[] = [];
    records.forEach((record) => {
      const absentTeacher = teachers.find((t) => t.id === record.teacherId);
      if (!absentTeacher || absentTeacher.status === 'Inactive' || absentTeacher.employeeType === 'Non-teaching') return;
      const slots = (absentTeacher.weeklyTimetable || []).filter((slot) => slot.day.toLowerCase() === dayName.toLowerCase());
      slots.forEach((slot) => {
        const id = `auto-${date}-${record.teacherId}-${slot.period}-${slot.grade.replace(/\s+/g, '')}-${slot.section}`;
        if (substitutionRequests.some((r) => r.id === id || (r.date === date && r.absentTeacherId === record.teacherId && r.period === slot.period && r.grade === slot.grade && r.section === slot.section))) return;
        const gradeNum = Number((slot.grade.match(/\d+/) || ['0'])[0]);
        const gradeBracket: SubstitutionRequest['gradeBracket'] = gradeNum >= 6 ? 'Grades 6-10' : gradeNum >= 3 ? 'Grades 3-5' : 'Grades 1-2';
        additions.push({
          id, date, absentTeacherId: absentTeacher.id, absentTeacherName: absentTeacher.name,
          branch: record.branch, period: slot.period, timing: `Period ${slot.period}`,
          grade: slot.grade, section: slot.section, gradeBracket, subject: slot.subject,
          status: 'Pending Allocation', priority: 'Normal', evaluations: [],
          approvalStatus: 'Not Submitted', updatedAt: new Date().toISOString(),
        });
      });
    });
    if (additions.length) setSubstitutionRequests((prev) => [...additions, ...prev]);
    return additions.length;
  };

  const submitDAR = (dar: DailyAcademicReport) => {
    setDailyAcademicReports((prev) => [dar, ...prev]);
    setRecentActivities((prev) => [
      {
        id: `act-log-${Date.now()}`,
        time: 'Just now',
        type: 'report',
        title: `DAR Submitted & Verified for Campus ${dar.branch}`,
        description: `Verified attendance (${dar.attendanceSummary.studentAttendancePercent}%), DDR, and support sessions.`,
        branch: dar.branch,
      },
      ...prev,
    ]);
  };

  const addObservation = (obs: ClassroomObservation) => {
    setClassroomObservations((prev) => [obs, ...prev]);
    setRecentActivities((prev) => [
      {
        id: `act-log-${Date.now()}`,
        time: 'Just now',
        type: 'observation',
        title: `Observation Logged: ${obs.teacherName}`,
        description: `Walkthrough completed in ${obs.grade} (${obs.subject}). Rating: ${obs.overallRating}.`,
        branch: obs.branch,
      },
      ...prev,
    ]);
  };

  const addCoachingPlan = (plan: CoachingPlan) => {
    setCoachingPlans((prev) => [plan, ...prev]);
  };

  const addIntervention = (intervention: StudentIntervention) => {
    setStudentInterventions((prev) => [intervention, ...prev]);
  };

  const resolveParentConcern = (ticketId: string, resolution: string) => {
    setParentConcerns((prev) =>
      prev.map((c) =>
        c.id === ticketId
          ? {
              ...c,
              status: 'Closed',
              resolutionSummary: resolution,
              slaDaysRemaining: 0,
            }
          : c
      )
    );
  };

  const toggleLeadershipAction = (actionId: string) => {
    setLeadershipActionItems((prev) =>
      prev.map((item) => {
        if (item.id === actionId) {
          const nextStatus: LeadershipActionItem['status'] =
            item.status === 'Closed' ? 'In Progress' : 'Closed';
          return { ...item, status: nextStatus };
        }
        return item;
      })
    );
  };

  const addLeadershipAction = (action: LeadershipActionItem) => {
    setLeadershipActionItems((prev) => [action, ...prev]);
  };

  const addParentCommunication = (comm: ParentCommunication) => {
    setParentCommunications((prev) => [comm, ...prev]);
  };

  const updateSyllabusChapters = (id: string, delta: number, lastLessonLogged?: string) => {
    setSyllabusProgress((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextCompleted = Math.max(0, Math.min(item.totalChapters, item.completedChapters + delta));
        const pct = nextCompleted / Math.max(1, item.totalChapters);
        const status: SyllabusProgress['status'] =
          pct >= 0.8 ? 'Ahead of Schedule' : pct >= 0.55 ? 'On Track' : 'Delayed';
        return {
          ...item,
          completedChapters: nextCompleted,
          status,
          lastLessonLogged: lastLessonLogged ?? item.lastLessonLogged,
        };
      })
    );
  };

  const addPTMRecord = (record: PTMRecord) => {
    setPtmRecords((prev) => [record, ...prev]);
  };

  const togglePTMStatus = (id: string) => {
    setPtmRecords((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: p.status === 'Completed' ? 'Scheduled' : 'Completed' } : p
      )
    );
  };

  const value = useMemo(
    () => ({
      academicYear,
      setAcademicYear,
      term,
      setTerm,
      selectedDate,
      setSelectedDate,
      currentBranch,
      setCurrentBranch,
      branches,
      teachers,
      teacherAttendance,
      substitutionRequests,
      dailyAcademicReports,
      classroomObservations,
      coachingPlans,
      trainingAcademySessions,
      syllabusProgress,
      studentInterventions,
      supportSessions,
      rrrSessions,
      ptmRecords,
      parentCommunications,
      parentConcerns,
      leadershipActionItems,
      recentActivities,
      addTeacher,
      updateTeacher,
      deleteTeacher,
      updateTeacherAttendance,
      markAllTeachersPresent,
      assignSubstitute,
      approveSubstitution,
      publishSubstitutionPlan,
      completeSubstitution,
      resolveUncoveredSubstitution,
      generateSubstitutionRequests,
      submitDAR,
      addObservation,
      addCoachingPlan,
      addIntervention,
      resolveParentConcern,
      toggleLeadershipAction,
      addLeadershipAction,
      addParentCommunication,
      updateSyllabusChapters,
      addPTMRecord,
      togglePTMStatus,
    }),
    [
      academicYear,
      term,
      selectedDate,
      currentBranch,
      branches,
      teachers,
      teacherAttendance,
      substitutionRequests,
      dailyAcademicReports,
      classroomObservations,
      coachingPlans,
      trainingAcademySessions,
      syllabusProgress,
      studentInterventions,
      supportSessions,
      rrrSessions,
      ptmRecords,
      parentCommunications,
      parentConcerns,
      leadershipActionItems,
      recentActivities,
      updateTeacher,
      deleteTeacher,
    ]
  );

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
};

export const useSchool = () => {
  const context = useContext(SchoolContext);
  if (!context) {
    throw new Error('useSchool must be used within a SchoolProvider');
  }
  return context;
};
