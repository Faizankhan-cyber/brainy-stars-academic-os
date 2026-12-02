import React, { useMemo } from 'react';
import {
  UsersRound,
  CalendarCheck,
  Shuffle,
  FileSpreadsheet,
  Eye,
  LifeBuoy,
} from 'lucide-react';
import { BranchCode, NavItemId } from '../../types/baos';
import { useSchool } from '../../context/SchoolContext';

interface HomeDashboardProps {
  onNavigate: (nav: NavItemId) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({ onNavigate }) => {
  const {
    academicYear,
    currentBranch,
    branches,
    teachers,
    teacherAttendance,
    substitutionRequests,
    dailyAcademicReports,
    classroomObservations,
    studentInterventions,
    syllabusProgress,
    leadershipActionItems,
    recentActivities,
    toggleLeadershipAction,
  } = useSchool();

  const inScope = (branch: BranchCode) => currentBranch === 'ALL' || branch === currentBranch;

  const scopedTeachers = useMemo(
    () => teachers.filter((t) => inScope(t.branch) && t.status !== 'Inactive'),
    [teachers, currentBranch]
  );

  const scopedAttendance = useMemo(
    () => teacherAttendance.filter((a) => inScope(a.branch)),
    [teacherAttendance, currentBranch]
  );

  const presentCount = useMemo(
    () =>
      scopedAttendance.filter(
        (a) => a.status === 'Present' || a.status === 'Late' || a.status === 'On Duty'
      ).length,
    [scopedAttendance]
  );

  const attendancePct = scopedAttendance.length
    ? `${((presentCount / scopedAttendance.length) * 100).toFixed(1)}%`
    : '—';

  const pendingSubs = useMemo(
    () =>
      substitutionRequests.filter(
        (s) =>
          inScope(s.branch) &&
          (s.status === 'Pending Allocation' ||
            s.status === 'Pending Approval' ||
            s.status === 'Uncovered')
      ).length,
    [substitutionRequests, currentBranch]
  );

  const pendingReports = useMemo(
    () =>
      dailyAcademicReports.filter((r) => inScope(r.branch) && r.status !== 'Verified').length,
    [dailyAcademicReports, currentBranch]
  );

  const scopedObservations = useMemo(
    () => classroomObservations.filter((o) => inScope(o.branch)).length,
    [classroomObservations, currentBranch]
  );

  const openInterventions = useMemo(
    () =>
      studentInterventions.filter(
        (i) => inScope(i.branch) && i.outcomeStatus !== 'Resolved / Exited'
      ).length,
    [studentInterventions, currentBranch]
  );

  const metrics = [
    {
      label: 'Teachers',
      value: String(scopedTeachers.length).padStart(2, '0'),
      note: currentBranch === 'ALL' ? 'Across all campuses' : `Active in ${currentBranch}`,
      icon: UsersRound,
      tone: 'purple',
      nav: 'operations-teachers' as NavItemId,
    },
    {
      label: 'Attendance',
      value: attendancePct,
      note: `${presentCount} of ${scopedAttendance.length} on duty`,
      icon: CalendarCheck,
      tone: 'green',
      nav: 'operations-attendance' as NavItemId,
    },
    {
      label: 'Substitutions',
      value: String(pendingSubs).padStart(2, '0'),
      note: pendingSubs === 1 ? 'Awaiting allocation' : 'Open cover requests',
      icon: Shuffle,
      tone: 'amber',
      nav: 'operations-substitution' as NavItemId,
    },
    {
      label: 'Daily reports',
      value: String(pendingReports).padStart(2, '0'),
      note: 'Need review',
      icon: FileSpreadsheet,
      tone: 'purple',
      nav: 'operations-daily-report' as NavItemId,
    },
    {
      label: 'Observations',
      value: String(scopedObservations).padStart(2, '0'),
      note: 'Recorded observations',
      icon: Eye,
      tone: 'green',
      nav: 'coaching-observations' as NavItemId,
    },
    {
      label: 'Interventions',
      value: String(openInterventions).padStart(2, '0'),
      note: 'Require follow-up',
      icon: LifeBuoy,
      tone: 'rose',
      nav: 'academics-interventions' as NavItemId,
    },
  ];

  const scopedActions = useMemo(
    () => leadershipActionItems.filter((a) => inScope(a.branch)),
    [leadershipActionItems, currentBranch]
  );

  const campusPulse = useMemo(() => {
    const visibleBranches =
      currentBranch === 'ALL' ? branches : branches.filter((b) => b.code === currentBranch);

    return visibleBranches.map((b) => {
      const bAtt = teacherAttendance.filter((a) => a.branch === b.code);
      const bPresent = bAtt.filter(
        (a) => a.status === 'Present' || a.status === 'Late' || a.status === 'On Duty'
      ).length;
      const pctNum = bAtt.length ? Math.round((bPresent / bAtt.length) * 100) : 100;
      const bOpenActions = leadershipActionItems.filter(
        (a) => a.branch === b.code && a.status !== 'Closed'
      ).length;
      const tone = pctNum >= 90 ? 'green' : pctNum >= 75 ? 'amber' : 'purple';
      const note =
        bOpenActions > 0
          ? `${bOpenActions} open action${bOpenActions > 1 ? 's' : ''}`
          : pctNum >= 90
          ? 'Strong attendance'
          : 'Attendance watch';

      return {
        code: b.code,
        name: b.name,
        note,
        pct: `${pctNum}%`,
        tone,
      };
    });
  }, [branches, currentBranch, teacherAttendance, leadershipActionItems]);

  const progressBands = useMemo(() => {
    const scoped = syllabusProgress.filter((s) => inScope(s.branch));
    const avgFor = (grades: string[]) => {
      const items = scoped.filter((s) => grades.some((g) => s.grade.includes(g)));
      if (!items.length) return 0;
      const total = items.reduce(
        (sum, item) => sum + (item.completedChapters / Math.max(1, item.totalChapters)) * 100,
        0
      );
      return Math.round(total / items.length);
    };

    return [
      { label: 'Primary (Grades 1–5)', pct: avgFor(['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5']), tone: 'purple' },
      { label: 'Middle school (Grades 6–8)', pct: avgFor(['Grade 6', 'Grade 7', 'Grade 8']), tone: 'green' },
      { label: 'Secondary (Grades 9–10)', pct: avgFor(['Grade 9', 'Grade 10']), tone: 'amber' },
    ];
  }, [syllabusProgress, currentBranch]);

  const scopedActivity = useMemo(
    () =>
      recentActivities
        .filter((a) => a.branch === 'ALL' || inScope(a.branch as BranchCode))
        .slice(0, 5),
    [recentActivities, currentBranch]
  );

  return (
    <div className="bsa-dashboard space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold leading-tight tracking-[-.025em] text-[#302a35] sm:text-3xl">
            Your school, at a glance
          </h2>
          <p className="mt-1 text-sm text-[#716879] sm:text-base">
            Priorities and live demo signals for{' '}
            <span className="font-semibold text-[#4f1f63]">
              {currentBranch === 'ALL' ? 'All Campuses' : currentBranch}
            </span>{' '}
            ({academicYear}).
          </p>
        </div>
        <span className="mt-1 hidden shrink-0 rounded-full bg-[#edf7e8] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-[#39752c] sm:inline">
          {academicYear}
        </span>
      </div>

      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 2xl:grid-cols-6">
        {metrics.map(({ label, value, note, icon: Icon, tone, nav }) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigate(nav)}
            className="metric-card flex min-w-0 flex-col rounded-[14px] border border-[#e8e1eb] bg-white p-4 text-left transition hover:border-[#cbb7d5] hover:shadow-sm"
          >
            <span
              className={`metric-icon metric-${tone} mb-2.5 flex h-10 w-10 items-center justify-center rounded-[10px]`}
            >
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold text-[#716879]">{label}</span>
            <span className="mt-1 text-2xl font-extrabold leading-tight tracking-tight text-[#302a35] sm:text-3xl">
              {value}
            </span>
            <span className="mt-1 text-xs leading-snug text-[#817687] sm:text-sm">{note}</span>
          </button>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="rounded-[14px] border border-[#e8e1eb] bg-white px-5 py-4 xl:col-span-7">
          <div className="mb-3 flex items-start justify-between gap-2 border-b border-[#eee8f0] pb-3">
            <div>
              <h3 className="text-lg font-bold text-[#302a35]">Priority actions</h3>
              <p className="mt-0.5 text-sm text-[#817687]">
                A short list of what needs action next.
              </p>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#fff4d9] px-3 py-1 text-xs font-bold text-[#9a650b]">
              {scopedActions.filter((a) => a.status !== 'Closed').length} OPEN
            </span>
          </div>
          {scopedActions.length === 0 ? (
            <p className="py-4 text-sm text-[#817687]">No priority actions for this campus.</p>
          ) : (
            scopedActions.map((a, i) => {
              const isDone = a.status === 'Closed';
              return (
                <div
                  key={a.id}
                  className={`flex min-h-[52px] items-start gap-3 py-3 ${
                    i ? 'border-t border-[#f0ebf2]' : ''
                  }`}
                >
                  <span
                    className={`mt-0.5 shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      isDone
                        ? 'bg-[#edf7e8] text-[#39752c]'
                        : a.priority === 'Critical' || a.priority === 'High'
                        ? 'bg-[#fff0f1] text-[#c51f48]'
                        : 'bg-[#f4ebf7] text-[#4f1f63]'
                    }`}
                  >
                    {isDone ? 'Done' : a.priority}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-semibold leading-snug sm:text-base ${
                        isDone ? 'text-[#817687] line-through' : 'text-[#302a35]'
                      }`}
                    >
                      {a.title}
                    </p>
                    <p className="mt-1 text-xs leading-normal text-[#817687] sm:text-sm">
                      Owner: {a.owner} · Due {a.dueDate}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleLeadershipAction(a.id)}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold sm:text-sm ${
                      isDone
                        ? 'border border-[#e8e1eb] text-[#817687]'
                        : 'bg-[#512064] text-white hover:bg-[#421750]'
                    }`}
                  >
                    {isDone ? 'Undo' : 'Complete'}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="rounded-[14px] border border-[#e8e1eb] bg-white px-5 py-4 xl:col-span-5">
          <div className="mb-3.5 border-b border-[#eee8f0] pb-3">
            <h3 className="text-lg font-bold text-[#302a35]">Campus pulse</h3>
            <p className="mt-0.5 text-sm text-[#817687]">A quick read across your school.</p>
          </div>
          <div className="space-y-4">
            {campusPulse.map((c) => (
              <div key={c.code} className="flex items-center gap-3">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    c.tone === 'green'
                      ? 'bg-[#59ab42]'
                      : c.tone === 'amber'
                      ? 'bg-[#f2a51a]'
                      : 'bg-[#512064]'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#302a35] sm:text-base">{c.name}</p>
                  <p className="mt-0.5 text-xs text-[#817687] sm:text-sm">{c.note}</p>
                </div>
                <span className="pr-1 text-base font-bold text-[#302a35] sm:text-lg">{c.pct}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="rounded-[14px] border border-[#e8e1eb] bg-white px-5 py-4 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between border-b border-[#eee8f0] pb-3">
            <div>
              <h3 className="text-lg font-bold text-[#302a35]">Academic progress</h3>
              <p className="mt-0.5 text-sm text-[#817687]">
                Syllabus completion across tracked grades.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('academics-syllabus')}
              className="text-xs font-semibold text-[#512064] hover:underline"
            >
              Open tracker
            </button>
          </div>
          {progressBands.map((g) => (
            <div key={g.label} className="mb-4 last:mb-1">
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="font-medium text-[#716879]">{g.label}</span>
                <span className="font-bold text-[#302a35]">{g.pct}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#f0eaf2]">
                <div
                  className={`progress-${g.tone} h-full rounded-full transition-all`}
                  style={{ width: `${g.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-[14px] border border-[#e8e1eb] bg-white px-5 py-4 xl:col-span-5">
          <div className="mb-3.5 border-b border-[#eee8f0] pb-3">
            <h3 className="text-lg font-bold text-[#302a35]">Recent activity</h3>
            <p className="mt-0.5 text-sm text-[#817687]">Updates from campus teams.</p>
          </div>
          {scopedActivity.map((a, i) => (
            <div
              key={a.id}
              className={`flex items-start gap-3 py-3 ${
                i ? 'border-t border-[#f0ebf2]' : ''
              }`}
            >
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#59ab42]" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug text-[#302a35] sm:text-base">
                  {a.title}
                </p>
                <p className="mt-0.5 text-xs leading-normal text-[#817687] sm:text-sm">
                  {a.branch} · {a.description}
                </p>
              </div>
              <span className="shrink-0 text-xs font-medium text-[#817687] sm:text-sm">
                {a.time}
              </span>
            </div>
          ))}
        </div>
      </section>

      <footer className="flex items-center justify-between gap-2 pt-2 text-xs text-[#8c8292]">
        <span>BSAOS · Academic operations, teacher growth and school improvement.</span>
        <span>DEMO · {academicYear}</span>
      </footer>
    </div>
  );
};
