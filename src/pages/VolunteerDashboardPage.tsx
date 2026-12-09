import React, { useState } from 'react';
import { CheckSquare, Plus, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ResponseTask } from '../types';
import { DemoBadge, StatusBadge } from '../components/UiPrimitives';

export const VolunteerDashboardPage: React.FC = () => {
  const { store, user, isAdmin, saveVolunteerProfile, createTask, updateTaskStatus } = useApp();
  const [name, setName] = useState(user?.name || '');
  const [location, setLocation] = useState(user?.location || '');
  const [skills, setSkills] = useState('First Aid, Shelter Intake, Local Language');
  const [availability, setAvailability] = useState<'Immediate' | 'Weekends' | 'On-Call'>('Immediate');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskType, setTaskType] = useState<ResponseTask['type']>('Verify report');
  const [taskLoc, setTaskLoc] = useState('');
  const [taskCaseId, setTaskCaseId] = useState('');
  const [assignedTo, setAssignedTo] = useState(store.users[1]?.uid || 'demo-volunteer-1');
  const [priority, setPriority] = useState<ResponseTask['priority']>('High');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveVolunteerProfile({
      name: name || 'Volunteer',
      location,
      skills: skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      availability
    });
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const assignee = store.users.find((u) => u.uid === assignedTo);
    await createTask({
      title: taskTitle,
      type: taskType,
      location: taskLoc,
      relatedCaseId: taskCaseId || undefined,
      assignedTo,
      assignedName: assignee?.name || 'Assigned Volunteer',
      priority
    });
    setTaskTitle('');
    setTaskLoc('');
    setTaskCaseId('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Volunteer & Field Response Coordination</h1>
        <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
          <Shield className="h-3.5 w-3.5 text-emerald-600" />
          Unverified volunteers cannot access restricted recovery records or private family contact details.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={handleSaveProfile} className="lg:col-span-5 command-card p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Volunteer Registration & Availability</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Deployment Location</label>
            <input
              required
              placeholder="e.g. Rajahmundry Relief Sector"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Skills (comma separated)</label>
            <input required value={skills} onChange={(e) => setSkills(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Availability</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value as any)}
              className="input-field"
            >
              <option value="Immediate">Immediate</option>
              <option value="On-Call">On-Call</option>
              <option value="Weekends">Weekends</option>
            </select>
          </div>
          <button type="submit" className="w-full btn-primary">
            Save Volunteer Profile
          </button>
        </form>

        <div className="lg:col-span-7 space-y-5">
          {isAdmin && (
            <form onSubmit={handleCreateTask} className="command-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Plus className="h-4 w-4 text-orange-600" />
                Assign Field Task (Administrator)
              </h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Task description"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="input-field sm:col-span-2"
                />
                <select
                  value={taskType}
                  onChange={(e) => setTaskType(e.target.value as any)}
                  className="input-field"
                >
                  <option value="Verify report">Verify a report</option>
                  <option value="Visit shelter">Visit a shelter</option>
                  <option value="Check rescue center">Check a rescue center</option>
                  <option value="Update case">Help update a case</option>
                  <option value="Assist reunification">Assist with reunification</option>
                </select>
                <select value={priority} onChange={(e) => setPriority(e.target.value as any)} className="input-field">
                  <option value="Critical">Critical Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Normal">Normal Priority</option>
                </select>
                <input
                  required
                  placeholder="Target Location / Shelter"
                  value={taskLoc}
                  onChange={(e) => setTaskLoc(e.target.value)}
                  className="input-field"
                />
                <input
                  placeholder="Case ID (optional)"
                  value={taskCaseId}
                  onChange={(e) => setTaskCaseId(e.target.value)}
                  className="input-field"
                />
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="input-field sm:col-span-2"
                >
                  {store.users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn-primary">
                Assign Task
              </button>
            </form>
          )}

          <div className="command-card p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-orange-600" />
              Assigned Response Tasks
            </h2>
            <div className="divide-y divide-slate-100">
              {store.responseTasks.map((task) => (
                <div key={task.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-orange-700">{task.type}</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-xs font-semibold text-slate-600">{task.priority}</span>
                        <DemoBadge isDemo={task.isDemo} />
                      </div>
                      <p className="text-sm font-bold text-slate-900 mt-0.5">{task.title}</p>
                      <p className="text-xs text-slate-500">
                        {task.location} · Assigned to: {task.assignedName}
                      </p>
                    </div>
                    <StatusBadge status={task.status} />
                  </div>
                  <div className="flex gap-2">
                    {(['Assigned', 'In Progress', 'Completed'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => updateTaskStatus(task.id, st)}
                        className={`rounded px-2.5 py-1 text-xs font-semibold border transition ${
                          task.status === st
                            ? 'bg-navy-900 text-white border-navy-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="command-card p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Registered Field Volunteers</h3>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              {store.volunteers.map((v) => (
                <div key={v.uid} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{v.name}</span>
                    <StatusBadge status={v.verified ? 'Verified' : 'Pending'} />
                  </div>
                  <p className="text-slate-500 mt-0.5">
                    {v.location} · {v.availability}
                  </p>
                  <p className="text-slate-600 mt-1">{v.skills.join(' · ')}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
