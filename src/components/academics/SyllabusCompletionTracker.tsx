import React, { useState } from 'react';
import { Search, Plus, Minus } from 'lucide-react';
import { BranchCode, SyllabusProgress } from '../../types/baos';
import { useSchool } from '../../context/SchoolContext';

interface SyllabusCompletionTrackerProps {
  currentBranch: BranchCode | 'ALL';
}

export const SyllabusCompletionTracker: React.FC<SyllabusCompletionTrackerProps> = ({
  currentBranch,
}) => {
  const { syllabusProgress, updateSyllabusChapters } = useSchool();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SyllabusProgress['status']>('ALL');

  const filteredList = syllabusProgress.filter((item) => {
    const matchesBranch = currentBranch === 'ALL' || item.branch === currentBranch;
    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !query ||
      item.grade.toLowerCase().includes(query) ||
      item.subject.toLowerCase().includes(query) ||
      item.teacherName.toLowerCase().includes(query);
    return matchesBranch && matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Syllabus Completion Tracker</h2>
          <p className="text-xs text-slate-500">
            Real-time curriculum velocity monitoring across Montessori albums and CBSE textbook chapters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              id="syllabus-search"
              name="syllabusSearch"
              type="text"
              aria-label="Search syllabus by grade, subject, or teacher"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search grade, subject, teacher..."
              className="h-8 rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-teal-500"
            />
          </div>
          <select
            id="syllabus-status-filter"
            name="syllabusStatusFilter"
            aria-label="Filter syllabus by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | SyllabusProgress['status'])}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="Ahead of Schedule">Ahead of Schedule</option>
            <option value="On Track">On Track</option>
            <option value="Delayed">Delayed</option>
          </select>
        </div>
      </div>

      {/* Progress Cards */}
      <div className="space-y-4">
        {filteredList.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No syllabus records match your current filter.
          </div>
        ) : (
          filteredList.map((item) => {
            const percent = Math.round((item.completedChapters / Math.max(1, item.totalChapters)) * 100);

            return (
              <div
                key={item.id}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-400"
              >
                <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-navy-950">
                        {item.grade} &bull; {item.subject}
                      </span>
                      <span className="rounded bg-navy-100 px-2 py-0.5 text-[10px] font-bold text-navy-900">
                        Campus: {item.branch}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">Lead Educator: {item.teacherName}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        item.status === 'On Track'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.status === 'Ahead of Schedule'
                          ? 'bg-teal-100 text-teal-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {item.status} (
                      {item.lagOrLeadWeeks === 0
                        ? 'On Schedule'
                        : `${item.lagOrLeadWeeks > 0 ? '+' : ''}${item.lagOrLeadWeeks} wks`}
                      )
                    </span>
                    <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                      <button
                        type="button"
                        aria-label={`Decrease completed chapters for ${item.grade} ${item.subject}`}
                        disabled={item.completedChapters <= 0}
                        onClick={() => updateSyllabusChapters(item.id, -1)}
                        className="rounded p-1 text-slate-600 hover:bg-white disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Increase completed chapters for ${item.grade} ${item.subject}`}
                        disabled={item.completedChapters >= item.totalChapters}
                        onClick={() => updateSyllabusChapters(item.id, 1)}
                        className="rounded p-1 text-teal-700 hover:bg-white disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Progress Bar & Chapter Counts */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>
                      Chapters Completed: <strong>{item.completedChapters}</strong> of {item.totalChapters}
                    </span>
                    <span className="font-bold text-teal-700">{percent}% Delivered</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.status === 'Delayed' ? 'bg-amber-500' : 'bg-teal-600'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-700">
                  <span className="mb-0.5 block text-[10px] font-bold uppercase text-slate-400">
                    Most Recently Logged Lesson Topic:
                  </span>
                  <p className="font-medium text-navy-950">{item.lastLessonLogged}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
