import React, { useState, useMemo } from 'react';
import { Bell, Building2, ChevronDown, Menu } from 'lucide-react';
import { NavItemId, BranchCode } from '../types/baos';
import { useSchool } from '../context/SchoolContext';
import { supabase } from '../lib/supabase';

interface HeaderProps {
  activeNav: NavItemId;
  onNavigate: (nav: NavItemId) => void;
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
  userEmail?: string | null;
  onSignOut?: () => void;
}

const META: Record<NavItemId, { section: string; title: string }> = {
  home: { section: 'Workspace', title: 'Executive Overview' },
  'operations-teachers': { section: 'School Operations', title: 'Teacher Master Database' },
  'operations-attendance': { section: 'School Operations', title: 'Teacher Attendance' },
  'operations-timetable': { section: 'School Operations', title: 'Timetable Management' },
  'operations-substitution': { section: 'School Operations', title: 'Substitution Engine' },
  'operations-daily-report': { section: 'School Operations', title: 'Daily Academic Report' },
  'operations-daily-ops': { section: 'School Operations', title: 'Daily Operating System' },
  'operations-branch': { section: 'School Operations', title: 'Branch Operations' },
  'coaching-observations': { section: 'Academic Excellence', title: 'Classroom Observation Tracker' },
  'coaching-plans': { section: 'Academic Excellence', title: 'Teacher Coaching Plans' },
  'coaching-performance': { section: 'Academic Excellence', title: 'Teacher Performance & Follow-up' },
  'coaching-academy': { section: 'Academic Excellence', title: 'Teacher Training Academy' },
  'academics-progress': { section: 'Academic Excellence', title: 'Academic Progress' },
  'academics-assessments': { section: 'Academic Excellence', title: 'Assessments' },
  'academics-syllabus': { section: 'Academic Excellence', title: 'Syllabus Tracker' },
  'academics-interventions': { section: 'Academic Excellence', title: 'Student Support' },
  'academics-grade9': { section: 'Academic Excellence', title: 'Grade 9 Support' },
  'academics-grade10': { section: 'Academic Excellence', title: 'Grade 10 Support' },
  'academics-rrr': { section: 'Academic Excellence', title: 'RRR Session Tracker' },
  'parents-ptm': { section: 'Parent Partnerships', title: 'PTM Tracker' },
  'parents-communication': { section: 'Parent Partnerships', title: 'Parent Communication' },
  'parents-concerns': { section: 'Parent Partnerships', title: 'Parent Concerns' },
  'leadership-executive': { section: 'Leadership & Reports', title: 'Executive Reports' },
  'leadership-branch': { section: 'Leadership & Reports', title: 'Branch Performance' },
  'leadership-review': { section: 'Leadership & Reports', title: 'Academic Review' },
  'leadership-actions': { section: 'Leadership & Reports', title: 'Leadership Actions' },
  settings: { section: 'System', title: 'Settings' },
};

export const Header: React.FC<HeaderProps> = ({
  activeNav,
  onNavigate,
  onToggleSidebar,
  isSidebarOpen,
  userEmail,
  onSignOut,
}) => {
  const {
    academicYear,
    setAcademicYear,
    currentBranch,
    setCurrentBranch,
    branches,
    substitutionRequests,
    dailyAcademicReports,
    parentConcerns,
    leadershipActionItems,
  } = useSchool();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [pwStatus, setPwStatus] = useState<string | null>(null);

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || newPassword.length < 6) {
      setPwStatus('Password must be at least 6 characters.');
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setPwStatus(error.message);
    } else {
      setPwStatus('Password saved!');
      setNewPassword('');
    }
  };

  const meta = META[activeNav] ?? META.home;

  const notifications = useMemo(() => {
    const scopeBranch = (b: BranchCode) => currentBranch === 'ALL' || b === currentBranch;
    const pendingSubs = substitutionRequests.filter(
      (s) =>
        scopeBranch(s.branch) &&
        (s.status === 'Pending Allocation' ||
          s.status === 'Pending Approval' ||
          s.status === 'Uncovered')
    ).length;
    const pendingReports = dailyAcademicReports.filter(
      (r) => scopeBranch(r.branch) && r.status !== 'Verified'
    ).length;
    const openConcerns = parentConcerns.filter(
      (c) => scopeBranch(c.branch) && c.status !== 'Closed'
    ).length;
    const openActions = leadershipActionItems.filter(
      (a) => scopeBranch(a.branch) && a.status !== 'Closed'
    ).length;

    const list: { id: string; title: string; detail: string; nav: NavItemId }[] = [];
    if (pendingSubs > 0) {
      list.push({
        id: 'subs',
        title: `${pendingSubs} substitution${pendingSubs > 1 ? 's' : ''} awaiting action`,
        detail: 'Assign or approve cover teachers',
        nav: 'operations-substitution',
      });
    }
    if (pendingReports > 0) {
      list.push({
        id: 'dars',
        title: `${pendingReports} daily report${pendingReports > 1 ? 's' : ''} pending review`,
        detail: 'Check daily academic submissions',
        nav: 'operations-daily-report',
      });
    }
    if (openConcerns > 0) {
      list.push({
        id: 'concerns',
        title: `${openConcerns} open parent concern${openConcerns > 1 ? 's' : ''}`,
        detail: 'Follow up with campus coordinators',
        nav: 'parents-concerns',
      });
    }
    if (openActions > 0) {
      list.push({
        id: 'actions',
        title: `${openActions} leadership action${openActions > 1 ? 's' : ''} open`,
        detail: 'Review pending follow-ups',
        nav: 'leadership-actions',
      });
    }
    return list;
  }, [
    currentBranch,
    substitutionRequests,
    dailyAcademicReports,
    parentConcerns,
    leadershipActionItems,
  ]);

  return (
    <header className="relative z-30 flex min-h-16 shrink-0 flex-col gap-2 border-b border-[#eae4ed] bg-white px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:py-0 md:px-[22px]">
      <div className="flex min-w-0 w-full items-center gap-2.5 sm:w-auto sm:flex-1 sm:gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? 'Collapse navigation' : 'Open navigation'}
          className="shrink-0 rounded-md p-1.5 text-[#6d6175] hover:bg-[#f4edf7]"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="hidden items-center gap-1.5 text-xs font-semibold uppercase tracking-[.08em] text-[#6d6175] sm:flex">
            <span>{meta.section}</span>
            <span className="text-[#b9acbf]">/</span>
            <span className="truncate">{meta.title}</span>
          </div>
          <h1 className="truncate text-lg font-bold leading-6 tracking-[-.02em] text-[#302a35] sm:text-xl sm:leading-7 md:text-2xl">
            {meta.title}
          </h1>
        </div>
      </div>

      <div className="flex w-full shrink-0 items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-2.5">
        <label
          htmlFor="header-branch-select"
          className="flex h-9 min-w-0 flex-1 items-center gap-1.5 rounded-[8px] border border-[#e8e1eb] bg-white px-2.5 text-xs text-[#302a35] sm:flex-initial sm:max-w-[235px] sm:gap-2 sm:px-3 sm:text-sm"
        >
          <Building2 className="h-4 w-4 shrink-0 text-[#59ab42]" />
          <select
            id="header-branch-select"
            name="currentBranch"
            aria-label="Campus"
            value={currentBranch}
            onChange={(e) => setCurrentBranch(e.target.value as BranchCode | 'ALL')}
            className="min-w-0 flex-1 appearance-none bg-transparent pr-1 font-medium outline-none"
          >
            <option value="ALL">All campuses</option>
            {branches.map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </select>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#817687]" />
        </label>

        <label
          htmlFor="header-year-select"
          className="hidden h-9 w-[135px] items-center gap-2 rounded-[8px] border border-[#e8e1eb] bg-white px-3 text-xs text-[#302a35] sm:flex sm:text-sm"
        >
          <select
            id="header-year-select"
            name="academicYear"
            aria-label="Academic year"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="min-w-0 flex-1 appearance-none bg-transparent font-medium outline-none"
          >
            <option value="2025-2026">2025–2026</option>
            <option value="2026-2027">2026–2027</option>
            <option value="2027-2028">2027–2028</option>
          </select>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#817687]" />
        </label>

        <div className="flex items-center gap-2 shrink-0">
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((open) => !open);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="relative flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#e8e1eb] bg-white text-[#4f1f63] hover:bg-[#f8f4fa]"
          >
            <Bell className="h-4 w-4" />
            {notifications.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c51f48] px-1 text-[10px] font-bold text-white">
                {notifications.length}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-11 z-50 w-72 rounded-xl border border-[#e8e1eb] bg-white p-3.5 shadow-lg">
              <div className="mb-2 flex items-center justify-between border-b border-[#f0ebf2] pb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6d6175]">
                  Operational Alerts
                </p>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-semibold text-[#512064] hover:underline"
                >
                  Close
                </button>
              </div>
              {notifications.length === 0 ? (
                <p className="py-2 text-xs text-[#817687]">All campus items are up to date.</p>
              ) : (
                <div className="space-y-1.5">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        onNavigate(n.nav);
                        setNotifOpen(false);
                      }}
                      className="w-full rounded-lg p-2 text-left transition hover:bg-[#f8f4fa]"
                    >
                      <p className="text-xs font-bold text-[#302a35]">{n.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#817687]">{n.detail}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((open) => !open);
              setNotifOpen(false);
            }}
            aria-label="Academic In-Charge profile"
            aria-expanded={profileOpen}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f4ebf7] text-xs font-bold text-[#4f1f63]"
          >
            AT
          </button>
          {profileOpen && (
            <div className="absolute right-0 top-11 z-50 w-56 rounded-lg border border-[#e8e1eb] bg-white p-3.5 shadow-lg">
              <p className="text-sm font-bold text-[#302a35]">Arshiya Tabasum</p>
              <p className="mt-1 text-xs text-[#817687]">Academic In-Charge</p>
              <p className="mt-0.5 text-xs text-[#817687]">Brainy Stars School</p>
              {userEmail && (
                <p className="mt-1.5 truncate text-[11px] font-medium text-[#512064]">{userEmail}</p>
              )}
              {onSignOut && supabase && (
                <form onSubmit={handleSetPassword} className="mt-3 border-t border-[#f0ebf2] pt-2.5">
                  <label htmlFor="profile-new-password" className="block text-[11px] font-semibold text-[#6d6175]">
                    Set / Update Password
                  </label>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      id="profile-new-password"
                      name="newPassword"
                      type="password"
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 6 chars"
                      className="min-w-0 flex-1 rounded-md border border-[#e8e1eb] px-2 py-1 text-xs outline-none focus:border-[#512064]"
                    />
                    <button
                      type="submit"
                      className="rounded-md bg-[#59ab42] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#4c9638]"
                    >
                      Save
                    </button>
                  </div>
                  {pwStatus && (
                    <p className="mt-1 text-[11px] font-medium text-[#4f1f63]">{pwStatus}</p>
                  )}
                </form>
              )}
              <div className="mt-3 flex gap-2">
                {onSignOut && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onSignOut();
                    }}
                    className="flex-1 rounded-md bg-[#512064] py-1.5 text-xs font-semibold text-white hover:bg-[#421750]"
                  >
                    Sign Out
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="flex-1 rounded-md bg-[#f4ebf7] py-1.5 text-xs font-semibold text-[#4f1f63]"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
        </div>
      </div>
    </header>
  );
};
