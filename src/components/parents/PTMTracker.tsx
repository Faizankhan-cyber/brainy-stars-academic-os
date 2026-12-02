import React, { useState } from 'react';
import { Star, Plus } from 'lucide-react';
import { BranchCode, PTMRecord } from '../../types/baos';
import { useSchool } from '../../context/SchoolContext';

interface PTMTrackerProps {
  currentBranch: BranchCode | 'ALL';
}

export const PTMTracker: React.FC<PTMTrackerProps> = ({ currentBranch }) => {
  const { ptmRecords, addPTMRecord, togglePTMStatus } = useSchool();
  const [showForm, setShowForm] = useState(false);
  const [grade, setGrade] = useState('Grade 4');
  const [branch, setBranch] = useState<BranchCode>(currentBranch === 'ALL' ? 'JAY' : currentBranch);
  const [meetingDate, setMeetingDate] = useState('2026-12-12');
  const [coordinator, setCoordinator] = useState('');
  const [agenda, setAgenda] = useState('');
  const [scheduledSlots, setScheduledSlots] = useState(25);

  const filteredPTM = ptmRecords.filter(
    (p) => currentBranch === 'ALL' || p.branch === currentBranch
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coordinator.trim() || !agenda.trim()) return;
    const record: PTMRecord = {
      id: `ptm-${Date.now()}`,
      branch,
      grade: grade.trim() || 'Grade 4',
      meetingDate,
      scheduledSlots: Math.max(1, scheduledSlots),
      attendedSlots: 0,
      averageParentRating: 5.0,
      coordinator: coordinator.trim(),
      agenda: agenda.trim(),
      status: 'Scheduled',
    };
    addPTMRecord(record);
    setCoordinator('');
    setAgenda('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Parent-Teacher Meeting (PTM) Tracker</h2>
          <p className="text-xs text-slate-500">
            Attendance rates, scheduling slots, and parent partnership feedback across conferences.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#512064] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#421750]"
          >
            <Plus className="h-3.5 w-3.5" />
            {showForm ? 'Cancel' : 'Schedule PTM'}
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2"
        >
          <div>
            <label htmlFor="ptm-grade" className="mb-1 block text-xs font-semibold text-slate-700">
              Grade / Cohort
            </label>
            <input
              id="ptm-grade"
              name="grade"
              type="text"
              required
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#512064]"
            />
          </div>
          <div>
            <label htmlFor="ptm-branch" className="mb-1 block text-xs font-semibold text-slate-700">
              Campus
            </label>
            <select
              id="ptm-branch"
              name="branch"
              value={branch}
              onChange={(e) => setBranch(e.target.value as BranchCode)}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#512064]"
            >
              <option value="JAY">Jayanagar (JAY)</option>
              <option value="KOR">Koramangala (KOR)</option>
            </select>
          </div>
          <div>
            <label htmlFor="ptm-date" className="mb-1 block text-xs font-semibold text-slate-700">
              Meeting Date
            </label>
            <input
              id="ptm-date"
              name="meetingDate"
              type="date"
              required
              value={meetingDate}
              onChange={(e) => setMeetingDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#512064]"
            />
          </div>
          <div>
            <label htmlFor="ptm-slots" className="mb-1 block text-xs font-semibold text-slate-700">
              Scheduled Slots
            </label>
            <input
              id="ptm-slots"
              name="scheduledSlots"
              type="number"
              min={1}
              required
              value={scheduledSlots}
              onChange={(e) => setScheduledSlots(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#512064]"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="ptm-coordinator" className="mb-1 block text-xs font-semibold text-slate-700">
              Lead Coordinator
            </label>
            <input
              id="ptm-coordinator"
              name="coordinator"
              type="text"
              required
              placeholder="e.g., Sr. Fatima Zahra"
              value={coordinator}
              onChange={(e) => setCoordinator(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#512064]"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="ptm-agenda" className="mb-1 block text-xs font-semibold text-slate-700">
              Conference Agenda
            </label>
            <textarea
              id="ptm-agenda"
              name="agenda"
              required
              rows={2}
              placeholder="Key academic & Montessori progress review points..."
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#512064]"
            />
          </div>
          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              className="rounded-lg bg-[#59ab42] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#4c9638]"
            >
              Save PTM Schedule
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {filteredPTM.map((ptm) => {
          const turnoutPercent = Math.round((ptm.attendedSlots / Math.max(1, ptm.scheduledSlots)) * 100);

          return (
            <div
              key={ptm.id}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-400"
            >
              <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-navy-950">{ptm.grade}</h3>
                    <span className="rounded bg-navy-100 px-2 py-0.5 text-[10px] font-bold text-navy-900">
                      Campus: {ptm.branch}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Meeting Date: <strong>{ptm.meetingDate}</strong> &bull; Lead Coordinator: {ptm.coordinator}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    <span>Parent Rating: {ptm.averageParentRating} / 5.0</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePTMStatus(ptm.id)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                      ptm.status === 'Completed'
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                    }`}
                    title="Click to toggle status"
                  >
                    {ptm.status}
                  </button>
                </div>
              </div>

              <div className="space-y-1 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                <span className="block text-[10px] font-bold uppercase text-slate-400">
                  Conference Agenda &amp; Deliberations
                </span>
                <p className="leading-relaxed text-slate-800">{ptm.agenda}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1 text-xs sm:grid-cols-3">
                <div>
                  <span className="block text-[10px] font-semibold uppercase text-slate-400">
                    Scheduled Slots
                  </span>
                  <strong className="text-slate-800">{ptm.scheduledSlots} Parents Booked</strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase text-slate-400">
                    Attended Conferences
                  </span>
                  <strong className="text-emerald-700">{ptm.attendedSlots} Conducted</strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase text-slate-400">
                    Turnout Engagement
                  </span>
                  <strong className="text-teal-700">{turnoutPercent}% Verified</strong>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
