import React, { useState, useEffect, useCallback } from 'react';

import {
  BookOpen,
  GraduationCap,
  Users,
  Award,
  Plus,
  Search,
  Edit3,
  Trash2,
  ChevronDown,
  ChevronUp,
  X,
  RefreshCw,
  Calendar,
  UserPlus,
  UserMinus,
  CheckCircle,
  AlertTriangle,
  Clock,
  ExternalLink,
} from 'lucide-react';
import professorService, {
  Course,
  CourseStudent,
  ProfessorDashboardStats,
  StudentSearchResult,
} from '../../../services/professorService';
import badgeService, { AwardedBadge } from '../../../services/badgeService';
import { useAuth } from '../../../context/AuthContext';

interface ProfessorDashboardProps {
  onNavigate: (page: string, data?: any) => void;
}

type TabType = 'overview' | 'courses' | 'badges' | 'events';

export const ProfessorDashboard: React.FC<ProfessorDashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<ProfessorDashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const statsData = await professorService.getDashboardStats();
      setStats(statsData);
    } catch (err: any) {
      console.error('Failed to load professor dashboard data:', err);
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  const tabs: { id: TabType; label: string; icon: any }[] = [
    { id: 'overview', label: 'Overview', icon: BookOpen },
    { id: 'courses', label: 'Courses', icon: GraduationCap },
    { id: 'badges', label: 'Badges', icon: Award },
    { id: 'events', label: 'Events', icon: Calendar },
  ];

  return (
    <div className="min-h-screen pt-5 md:pt-16 pb-16 md:pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-px bg-[#FF0000]"></div>
            <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
              Professor
            </span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
            Dashboard
          </h1>
          <p className="text-gray-500 text-base font-medium">
            {user?.name || 'Professor'}{user?.university_name ? ` — ${user.university_name}` : ''}
          </p>
        </div>

        {/* Tabs */}
        <div className="overflow-x-auto scrollbar-hide rounded-xl bg-gray-100 mb-8">
          <div className="flex p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon size={16} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} />
              <span className="text-sm">{error}</span>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-red-500 hover:text-red-700 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Content */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <RefreshCw size={28} className="text-[#FF0000] animate-spin" />
          </div>
        ) : (
          <div>
            {activeTab === 'overview' && (
              <OverviewTab stats={stats} onRefresh={loadInitialData} />
            )}
            {activeTab === 'courses' && (
              <CoursesTab onNavigate={onNavigate} />
            )}
            {activeTab === 'badges' && (
              <BadgesTab />
            )}
            {activeTab === 'events' && (
              <EventsTab onNavigate={onNavigate} />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== OVERVIEW TAB ====================

interface OverviewTabProps {
  stats: ProfessorDashboardStats | null;
  onRefresh: () => Promise<void>;
}

const OverviewTab: React.FC<OverviewTabProps> = ({ stats, onRefresh }) => {
  const statCards = [
    { label: 'Total Courses', value: stats?.total_courses || 0, icon: BookOpen },
    { label: 'Active Courses', value: stats?.active_courses || 0, icon: GraduationCap },
    { label: 'Total Students', value: stats?.total_students || 0, icon: Users },
    { label: 'Badges Awarded', value: stats?.badges_awarded || 0, icon: Award },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <div key={index} className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                <stat.icon size={24} className="text-[#FF0000]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-2xl text-gray-900 font-normal">{stat.value.toLocaleString()}</p>
                <p className="text-gray-500 text-sm truncate">{stat.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">Quick Actions</h2>
          <button
            onClick={onRefresh}
            className="flex items-center gap-2 text-gray-400 hover:text-gray-600 transition-colors text-sm"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { icon: Plus, title: 'Create Course', desc: 'Add a new course and start managing students' },
            { icon: Award, title: 'Award Badges', desc: 'Recognize top-performing students in your courses' },
            { icon: Users, title: 'Manage Students', desc: 'Enroll and manage students across your courses' },
          ].map((action, i) => (
            <div key={i} className="group p-5 rounded-2xl bg-white border border-gray-100 hover:border-[#FF0000]/30 hover:shadow-md transition-all cursor-pointer">
              <div className="w-11 h-11 rounded-xl bg-red-50 group-hover:bg-[#FF0000] flex items-center justify-center mb-3 transition-colors">
                <action.icon size={22} className="text-[#FF0000] group-hover:text-white transition-colors" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 mb-1">{action.title}</h3>
              <p className="text-gray-500 text-xs leading-relaxed">{action.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ==================== COURSES TAB ====================

interface CoursesTabProps {
  onNavigate: (page: string, data?: any) => void;
}

const CoursesTab: React.FC<CoursesTabProps> = ({ onNavigate }) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', code: '', description: '', semester: '' });
  const [isCreating, setIsCreating] = useState(false);

  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editForm, setEditForm] = useState({ name: '', code: '', description: '', semester: '', status: '' });
  const [isEditing, setIsEditing] = useState(false);

  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(null);
  const [courseStudents, setCourseStudents] = useState<Record<string, CourseStudent[]>>({});
  const [loadingStudents, setLoadingStudents] = useState<string | null>(null);

  const [enrollCourseId, setEnrollCourseId] = useState<string | null>(null);
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<StudentSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [enrollingStudentId, setEnrollingStudentId] = useState<string | null>(null);
  const [removingStudentId, setRemovingStudentId] = useState<string | null>(null);
  const [deletingCourseId, setDeletingCourseId] = useState<string | null>(null);

  useEffect(() => { loadCourses(); }, []);

  const loadCourses = async () => {
    setIsLoading(true);
    setError(null);
    try { const data = await professorService.getCourses(); setCourses(data); }
    catch (err: any) { setError(err.message || 'Failed to load courses'); }
    finally { setIsLoading(false); }
  };

  const handleCreateCourse = async () => {
    if (!createForm.name.trim()) return;
    setIsCreating(true);
    try {
      const newCourse = await professorService.createCourse({
        name: createForm.name.trim(),
        code: createForm.code.trim() || undefined,
        description: createForm.description.trim() || undefined,
        semester: createForm.semester.trim() || undefined,
      });
      setCourses(prev => [newCourse, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ name: '', code: '', description: '', semester: '' });
    } catch (err: any) { setError(err.message || 'Failed to create course'); }
    finally { setIsCreating(false); }
  };

  const handleEditCourse = async () => {
    if (!editingCourse || !editForm.name.trim()) return;
    setIsEditing(true);
    try {
      const updated = await professorService.updateCourse(editingCourse.id, {
        name: editForm.name.trim(),
        code: editForm.code.trim() || undefined,
        description: editForm.description.trim() || undefined,
        semester: editForm.semester.trim() || undefined,
        status: editForm.status as Course['status'],
      });
      setCourses(prev => prev.map(c => c.id === updated.id ? updated : c));
      setEditingCourse(null);
    } catch (err: any) { setError(err.message || 'Failed to update course'); }
    finally { setIsEditing(false); }
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!window.confirm('Are you sure you want to delete this course? This action cannot be undone.')) return;
    setDeletingCourseId(courseId);
    try {
      await professorService.deleteCourse(courseId);
      setCourses(prev => prev.filter(c => c.id !== courseId));
      if (expandedCourseId === courseId) setExpandedCourseId(null);
    } catch (err: any) { setError(err.message || 'Failed to delete course'); }
    finally { setDeletingCourseId(null); }
  };

  const handleToggleExpand = async (courseId: string) => {
    if (expandedCourseId === courseId) { setExpandedCourseId(null); setEnrollCourseId(null); return; }
    setExpandedCourseId(courseId);
    setEnrollCourseId(null);
    if (!courseStudents[courseId]) {
      setLoadingStudents(courseId);
      try {
        const students = await professorService.getCourseStudents(courseId);
        setCourseStudents(prev => ({ ...prev, [courseId]: students }));
      } catch (err: any) { setError(err.message || 'Failed to load students'); }
      finally { setLoadingStudents(null); }
    }
  };

  const handleSearchStudents = useCallback(async (query: string) => {
    setStudentSearchQuery(query);
    if (query.trim().length < 2) { setSearchResults([]); return; }
    setIsSearching(true);
    try { const results = await professorService.searchStudents(query.trim()); setSearchResults(results); }
    catch (err: any) { console.error('Failed to search students:', err); }
    finally { setIsSearching(false); }
  }, []);

  const handleEnrollStudent = async (courseId: string, studentId: string) => {
    setEnrollingStudentId(studentId);
    try {
      await professorService.enrollStudent(courseId, studentId);
      const students = await professorService.getCourseStudents(courseId);
      setCourseStudents(prev => ({ ...prev, [courseId]: students }));
      setCourses(prev => prev.map(c => c.id === courseId ? { ...c, student_count: students.length } : c));
      setSearchResults(prev => prev.filter(s => s.id !== studentId));
    } catch (err: any) { setError(err.message || 'Failed to enroll student'); }
    finally { setEnrollingStudentId(null); }
  };

  const handleRemoveStudent = async (courseId: string, studentId: string) => {
    if (!window.confirm('Remove this student from the course?')) return;
    setRemovingStudentId(studentId);
    try {
      await professorService.removeStudent(courseId, studentId);
      setCourseStudents(prev => ({ ...prev, [courseId]: (prev[courseId] || []).filter(s => s.id !== studentId) }));
      setCourses(prev => prev.map(c => c.id === courseId ? { ...c, student_count: Math.max(0, c.student_count - 1) } : c));
    } catch (err: any) { setError(err.message || 'Failed to remove student'); }
    finally { setRemovingStudentId(null); }
  };

  const openEditModal = (course: Course) => {
    setEditingCourse(course);
    setEditForm({ name: course.name, code: course.code || '', description: course.description || '', semester: course.semester || '', status: course.status });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="px-2.5 py-1 rounded-full bg-green-50 text-green-600 border border-green-200 text-xs font-medium">Active</span>;
      case 'completed':
        return <span className="px-2.5 py-1 rounded-full bg-yellow-50 text-yellow-600 border border-yellow-200 text-xs font-medium">Completed</span>;
      case 'archived':
        return <span className="px-2.5 py-1 rounded-full bg-gray-50 text-gray-500 border border-gray-200 text-xs font-medium">Archived</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full bg-gray-50 text-gray-500 border border-gray-200 text-xs font-medium">{status}</span>;
    }
  };

  const inputClass = "w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <RefreshCw size={28} className="text-[#FF0000] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-between">
          <div className="flex items-center gap-2"><AlertTriangle size={18} /><span className="text-sm">{error}</span></div>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700"><X size={18} /></button>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Your Courses</h2>
          <p className="text-gray-500 text-xs">{courses.length} course{courses.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="glow-button relative flex items-center gap-2 px-5 py-2.5 bg-transparent text-[#FF0000] border-2 border-[#FF0000] rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-[#FF0000] hover:text-white shadow-sm hover:shadow-lg hover:shadow-red-500/30 transition-all duration-200 overflow-hidden active:scale-[0.98]"
        >
          <Plus size={16} />
          Create Course
        </button>
      </div>

      {/* Courses List */}
      {courses.length > 0 ? (
        <div className="space-y-4">
          {courses.map(course => (
            <div key={course.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all">
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-base font-bold text-gray-900 truncate">{course.name}</h3>
                      {getStatusBadge(course.status)}
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
                      {course.code && (
                        <span className="flex items-center gap-1"><BookOpen size={13} />{course.code}</span>
                      )}
                      {course.semester && (
                        <span className="flex items-center gap-1"><Calendar size={13} />{course.semester}</span>
                      )}
                      <span className="flex items-center gap-1">
                        <Users size={13} />
                        {course.student_count} student{course.student_count !== 1 ? 's' : ''}
                      </span>
                      {course.department_name && (
                        <span className="text-gray-400">{course.department_name}</span>
                      )}
                    </div>
                    {course.description && (
                      <p className="text-gray-500 text-xs mt-2 line-clamp-2">{course.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 ml-4">
                    <button onClick={() => openEditModal(course)} className="p-2 rounded-lg text-gray-400 hover:text-[#FF0000] hover:bg-red-50 transition-colors" title="Edit">
                      <Edit3 size={15} />
                    </button>
                    <button onClick={() => handleDeleteCourse(course.id)} disabled={deletingCourseId === course.id} className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50" title="Delete">
                      {deletingCourseId === course.id ? <RefreshCw size={15} className="animate-spin" /> : <Trash2 size={15} />}
                    </button>
                    <button onClick={() => handleToggleExpand(course.id)} className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors" title={expandedCourseId === course.id ? 'Hide students' : 'Show students'}>
                      {expandedCourseId === course.id ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Expanded Students */}
              {expandedCourseId === course.id && (
                <div className="border-t border-gray-100 bg-gray-50/50">
                  {loadingStudents === course.id ? (
                    <div className="p-6 flex justify-center">
                      <RefreshCw size={20} className="text-[#FF0000] animate-spin" />
                    </div>
                  ) : (
                    <>
                      <div className="p-4 border-b border-gray-100">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                            Enrolled Students ({(courseStudents[course.id] || []).length})
                          </h4>
                          {enrollCourseId !== course.id ? (
                            <button
                              onClick={() => { setEnrollCourseId(course.id); setStudentSearchQuery(''); setSearchResults([]); }}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FF0000] text-white rounded-lg text-xs font-medium hover:bg-red-600 transition-colors"
                            >
                              <UserPlus size={13} /> Enroll Student
                            </button>
                          ) : (
                            <button
                              onClick={() => { setEnrollCourseId(null); setStudentSearchQuery(''); setSearchResults([]); }}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-200 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-300 transition-colors"
                            >
                              <X size={13} /> Cancel
                            </button>
                          )}
                        </div>

                        {enrollCourseId === course.id && (
                          <div className="mb-4">
                            <div className="relative mb-3">
                              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                              <input
                                type="text"
                                placeholder="Search students by name, email, or major..."
                                value={studentSearchQuery}
                                onChange={(e) => handleSearchStudents(e.target.value)}
                                className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all"
                                autoFocus
                              />
                              {isSearching && <RefreshCw size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#FF0000] animate-spin" />}
                            </div>

                            {searchResults.length > 0 && (
                              <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100 max-h-48 overflow-y-auto">
                                {searchResults.map(student => {
                                  const alreadyEnrolled = (courseStudents[course.id] || []).some(s => s.id === student.id);
                                  return (
                                    <div key={student.id} className="px-3 py-2.5 flex items-center justify-between">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                          {student.profile_picture ? (
                                            <img src={student.profile_picture} alt="" className="w-8 h-8 rounded-full object-cover" />
                                          ) : (
                                            <Users size={14} className="text-gray-400" />
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <p className="text-sm font-medium text-gray-900 truncate">{student.name}</p>
                                          <p className="text-xs text-gray-500 truncate">{student.email}{student.major && ` — ${student.major}`}</p>
                                        </div>
                                      </div>
                                      {alreadyEnrolled ? (
                                        <span className="text-xs text-green-600 font-medium flex items-center gap-1 flex-shrink-0"><CheckCircle size={12} />Enrolled</span>
                                      ) : (
                                        <button
                                          onClick={() => handleEnrollStudent(course.id, student.id)}
                                          disabled={enrollingStudentId === student.id}
                                          className="flex items-center gap-1 px-2.5 py-1 bg-red-50 text-[#FF0000] rounded-lg text-xs font-medium hover:bg-red-100 transition-colors disabled:opacity-50 flex-shrink-0"
                                        >
                                          {enrollingStudentId === student.id ? <RefreshCw size={12} className="animate-spin" /> : <UserPlus size={12} />}
                                          Enroll
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {studentSearchQuery.trim().length >= 2 && !isSearching && searchResults.length === 0 && (
                              <p className="text-center text-gray-400 text-sm py-3">No students found</p>
                            )}
                          </div>
                        )}
                      </div>

                      {(courseStudents[course.id] || []).length > 0 ? (
                        <div className="divide-y divide-gray-100">
                          {(courseStudents[course.id] || []).map(student => (
                            <div key={student.id} className="px-5 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                  {student.profile_picture ? (
                                    <img src={student.profile_picture} alt="" className="w-9 h-9 rounded-full object-cover" />
                                  ) : (
                                    <Users size={16} className="text-gray-400" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-gray-900 truncate">{student.name}</p>
                                  <p className="text-xs text-gray-500 truncate">
                                    {student.email}{student.major && ` — ${student.major}`}{student.year_of_study && ` (${student.year_of_study})`}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <span className="text-xs text-gray-400">{new Date(student.enrolled_at).toLocaleDateString()}</span>
                                <button onClick={() => handleRemoveStudent(course.id, student.id)} disabled={removingStudentId === student.id} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50" title="Remove">
                                  {removingStudentId === student.id ? <RefreshCw size={14} className="animate-spin" /> : <UserMinus size={14} />}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-6 text-center text-gray-400">
                          <Users size={32} className="mx-auto mb-2 opacity-50" />
                          <p className="text-sm">No students enrolled yet</p>
                          <p className="text-xs">Use the "Enroll Student" button to add students</p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-50 flex items-center justify-center">
            <BookOpen size={28} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">No courses yet</h3>
          <p className="text-gray-500 text-sm mb-6 max-w-md mx-auto">Create your first course to start managing students and awarding badges.</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="glow-button relative inline-flex items-center gap-2 px-6 py-2.5 bg-transparent text-[#FF0000] border-2 border-[#FF0000] rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-[#FF0000] hover:text-white shadow-sm hover:shadow-lg hover:shadow-red-500/30 transition-all duration-200 overflow-hidden active:scale-[0.98]"
          >
            <Plus size={16} />
            Create Your First Course
          </button>
        </div>
      )}

      {/* Create Course Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowCreateModal(false)} />
          <div className="relative bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Create New Course</h3>
              <button onClick={() => setShowCreateModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Course Name *</label>
                <input type="text" value={createForm.name} onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))} placeholder="e.g. Introduction to Computer Science" className={inputClass} autoFocus />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Course Code</label>
                <input type="text" value={createForm.code} onChange={(e) => setCreateForm(prev => ({ ...prev, code: e.target.value }))} placeholder="e.g. CS101" className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={createForm.description} onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))} placeholder="Brief description of the course..." rows={3} className={`${inputClass} resize-none`} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                <input type="text" value={createForm.semester} onChange={(e) => setCreateForm(prev => ({ ...prev, semester: e.target.value }))} placeholder="e.g. Spring 2026" className={inputClass} />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button onClick={() => setShowCreateModal(false)} className="px-4 py-2.5 text-gray-600 font-medium text-sm hover:bg-gray-100 rounded-xl transition-colors">Cancel</button>
              <button
                onClick={handleCreateCourse}
                disabled={!createForm.name.trim() || isCreating}
                className="px-5 py-2.5 bg-[#FF0000] text-white font-medium text-sm rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isCreating && <RefreshCw size={16} className="animate-spin" />}
                Create Course
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Course Modal */}
      {editingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setEditingCourse(null)} />
          <div className="relative bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Edit Course</h3>
              <button onClick={() => setEditingCourse(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Course Name *</label>
                <input type="text" value={editForm.name} onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Course Code</label>
                <input type="text" value={editForm.code} onChange={(e) => setEditForm(prev => ({ ...prev, code: e.target.value }))} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={editForm.description} onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))} rows={3} className={`${inputClass} resize-none`} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                <input type="text" value={editForm.semester} onChange={(e) => setEditForm(prev => ({ ...prev, semester: e.target.value }))} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select value={editForm.status} onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value }))} className={inputClass}>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button onClick={() => setEditingCourse(null)} className="px-4 py-2.5 text-gray-600 font-medium text-sm hover:bg-gray-100 rounded-xl transition-colors">Cancel</button>
              <button
                onClick={handleEditCourse}
                disabled={!editForm.name.trim() || isEditing}
                className="px-5 py-2.5 bg-[#FF0000] text-white font-medium text-sm rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isEditing && <RefreshCw size={16} className="animate-spin" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== BADGES TAB ====================

const BadgesTab: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [awardCourseId, setAwardCourseId] = useState<string | null>(null);
  const [awardCourseName, setAwardCourseName] = useState('');
  const [awardStudents, setAwardStudents] = useState<CourseStudent[]>([]);
  const [loadingAwardStudents, setLoadingAwardStudents] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [customBadgeName, setCustomBadgeName] = useState('');
  const [isAwarding, setIsAwarding] = useState(false);
  const [awardSuccess, setAwardSuccess] = useState<string | null>(null);

  const [awardedBadges, setAwardedBadges] = useState<AwardedBadge[]>([]);
  const [loadingBadges, setLoadingBadges] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [coursesData, badgesData] = await Promise.all([professorService.getCourses(), badgeService.getAwardedByMe()]);
      setCourses(coursesData);
      setAwardedBadges(badgesData);
    } catch (err: any) { setError(err.message || 'Failed to load data'); }
    finally { setIsLoading(false); setLoadingBadges(false); }
  };

  const openAwardModal = async (courseId: string, courseName: string) => {
    setAwardCourseId(courseId);
    setAwardCourseName(courseName);
    setSelectedStudentIds(new Set());
    setCustomBadgeName('');
    setAwardSuccess(null);
    setLoadingAwardStudents(true);
    try { const students = await professorService.getCourseStudents(courseId); setAwardStudents(students); }
    catch (err: any) { setError(err.message || 'Failed to load course students'); setAwardCourseId(null); }
    finally { setLoadingAwardStudents(false); }
  };

  const toggleStudentSelection = (studentId: string) => {
    setSelectedStudentIds(prev => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId); else next.add(studentId);
      return next;
    });
  };

  const maxBadges = Math.max(1, Math.ceil(awardStudents.length * 0.01));

  const handleAwardBadges = async () => {
    if (!awardCourseId || selectedStudentIds.size === 0) return;
    setIsAwarding(true);
    setAwardSuccess(null);
    try {
      const awarded = await badgeService.awardBestStudent(awardCourseId, Array.from(selectedStudentIds), customBadgeName.trim() || undefined);
      setAwardSuccess(`Successfully awarded ${awarded.length} badge${awarded.length !== 1 ? 's' : ''}!`);
      setSelectedStudentIds(new Set());
      const updatedBadges = await badgeService.getAwardedByMe();
      setAwardedBadges(updatedBadges);
    } catch (err: any) { setError(err.message || 'Failed to award badges'); }
    finally { setIsAwarding(false); }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <RefreshCw size={28} className="text-[#FF0000] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-between">
          <div className="flex items-center gap-2"><AlertTriangle size={18} /><span className="text-sm">{error}</span></div>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700"><X size={18} /></button>
        </div>
      )}

      {/* Award Badges Section */}
      <div>
        <h2 className="text-lg font-bold text-gray-900 mb-4">Award Best Student Badges</h2>
        {courses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {courses.map(course => (
              <div key={course.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-gray-900 truncate">{course.name}</h3>
                    <p className="text-xs text-gray-500">{course.code && `${course.code} — `}{course.semester || 'No semester'}</p>
                    <p className="text-xs text-gray-400 mt-1">{course.student_count} student{course.student_count !== 1 ? 's' : ''} enrolled</p>
                  </div>
                  {course.status === 'active' ? (
                    <span className="px-2 py-0.5 rounded-full bg-green-50 text-green-600 border border-green-200 text-xs font-medium flex-shrink-0">Active</span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-gray-50 text-gray-500 border border-gray-200 text-xs font-medium flex-shrink-0">{course.status}</span>
                  )}
                </div>
                <button
                  onClick={() => openAwardModal(course.id, course.name)}
                  disabled={course.student_count === 0}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-[#FF0000] rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Award size={15} />
                  Award Best Student
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
            <Award size={40} className="mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500 text-sm">Create courses first to award badges to students.</p>
          </div>
        )}
      </div>

      {/* Badges History */}
      <div>
        <h2 className="text-lg font-bold text-gray-900 mb-4">Badges You've Awarded</h2>
        {loadingBadges ? (
          <div className="flex items-center justify-center py-10">
            <RefreshCw size={24} className="text-[#FF0000] animate-spin" />
          </div>
        ) : awardedBadges.length > 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="divide-y divide-gray-100">
              {awardedBadges.map(badge => (
                <div key={badge.id} className="px-5 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                      <Award size={20} className="text-[#FF0000]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{badge.name}</p>
                      <p className="text-xs text-gray-500 truncate">Awarded to: {badge.awarded_to_name} ({badge.awarded_to_email})</p>
                      {badge.course_name && <p className="text-xs text-gray-400">Course: {badge.course_name}</p>}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-4">
                    <span className="px-2.5 py-1 rounded-full bg-red-50 text-[#FF0000] border border-red-200 text-xs font-medium">Best Student</span>
                    <p className="text-xs text-gray-400 mt-1">{new Date(badge.awarded_at).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
            <Award size={40} className="mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500 text-sm">No badges awarded yet.</p>
            <p className="text-gray-400 text-xs mt-1">Badges you award to students will appear here.</p>
          </div>
        )}
      </div>

      {/* Award Badge Modal */}
      {awardCourseId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setAwardCourseId(null)} />
          <div className="relative bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Award Best Student</h3>
                <p className="text-sm text-gray-500">{awardCourseName}</p>
              </div>
              <button onClick={() => setAwardCourseId(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X size={20} /></button>
            </div>

            {awardSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm flex items-center gap-2">
                <CheckCircle size={16} />{awardSuccess}
              </div>
            )}

            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-[#FF0000] text-sm flex items-start gap-2">
              <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Top 1% Rule</p>
                <p className="text-xs mt-0.5 text-red-400">
                  You can select up to {maxBadges} student{maxBadges !== 1 ? 's' : ''} (top 1% of {awardStudents.length} enrolled).
                  {selectedStudentIds.size > 0 && ` Selected: ${selectedStudentIds.size}/${maxBadges}`}
                </p>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Custom Badge Name (optional)</label>
              <input
                type="text"
                value={customBadgeName}
                onChange={(e) => setCustomBadgeName(e.target.value)}
                placeholder={`Best Student — ${awardCourseName}`}
                className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all"
              />
            </div>

            {loadingAwardStudents ? (
              <div className="flex items-center justify-center py-10">
                <RefreshCw size={20} className="text-[#FF0000] animate-spin" />
              </div>
            ) : awardStudents.length > 0 ? (
              <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 max-h-64 overflow-y-auto">
                {awardStudents.map(student => {
                  const isSelected = selectedStudentIds.has(student.id);
                  const isDisabled = !isSelected && selectedStudentIds.size >= maxBadges;
                  return (
                    <label key={student.id} className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${isSelected ? 'bg-red-50' : isDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => { if (!isDisabled || isSelected) toggleStudentSelection(student.id); }}
                        disabled={isDisabled && !isSelected}
                        className="w-4 h-4 rounded border-gray-300 text-[#FF0000] focus:ring-[#FF0000]"
                      />
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                        {student.profile_picture ? (
                          <img src={student.profile_picture} alt="" className="w-8 h-8 rounded-full object-cover" />
                        ) : (
                          <Users size={14} className="text-gray-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{student.name}</p>
                        <p className="text-xs text-gray-500 truncate">{student.email}{student.major && ` — ${student.major}`}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">
                <Users size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">No students enrolled in this course</p>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 mt-6">
              <button onClick={() => setAwardCourseId(null)} className="px-4 py-2.5 text-gray-600 font-medium text-sm hover:bg-gray-100 rounded-xl transition-colors">
                {awardSuccess ? 'Close' : 'Cancel'}
              </button>
              {!awardSuccess && (
                <button
                  onClick={handleAwardBadges}
                  disabled={selectedStudentIds.size === 0 || isAwarding}
                  className="px-5 py-2.5 bg-[#FF0000] text-white font-medium text-sm rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isAwarding ? <RefreshCw size={16} className="animate-spin" /> : <Award size={16} />}
                  Award Badge{selectedStudentIds.size > 1 ? 's' : ''}
                  {selectedStudentIds.size > 0 && ` (${selectedStudentIds.size})`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== EVENTS TAB ====================

interface EventsTabProps {
  onNavigate: (page: string, data?: any) => void;
}

interface ProfessorEvent {
  id: string;
  title: string;
  date_time: string;
  status?: string;
  registration_count?: number;
  is_public?: boolean;
  location?: string;
}

const EventsTab: React.FC<EventsTabProps> = ({ onNavigate }) => {
  const [events, setEvents] = useState<ProfessorEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { loadEvents(); }, []);

  const loadEvents = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { api } = await import('../../../services/api');
      const response: any = await api.get('/users/me/created');
      const eventsData = response.data || response;
      const mapped = (Array.isArray(eventsData) ? eventsData : []).map((e: any) => ({
        id: e.id?.toString() || '',
        title: e.title || '',
        date_time: e.date_time || e.date || '',
        status: new Date(e.date_time || e.date || '') >= new Date() ? 'upcoming' : 'past',
        registration_count: e.registration_count || e.participants || 0,
        is_public: e.is_public !== undefined ? e.is_public : true,
        location: e.location || e.location_name || '',
      }));
      setEvents(mapped);
    } catch (err: any) { setError(err.message || 'Failed to load events'); }
    finally { setIsLoading(false); }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'No date';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <RefreshCw size={28} className="text-[#FF0000] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-between">
          <div className="flex items-center gap-2"><AlertTriangle size={18} /><span className="text-sm">{error}</span></div>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700"><X size={18} /></button>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Your Events</h2>
          <p className="text-gray-500 text-xs">{events.length} event{events.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => onNavigate('createevent')}
          className="glow-button relative flex items-center gap-2 px-5 py-2.5 bg-transparent text-[#FF0000] border-2 border-[#FF0000] rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-[#FF0000] hover:text-white shadow-sm hover:shadow-lg hover:shadow-red-500/30 transition-all duration-200 overflow-hidden active:scale-[0.98]"
        >
          <Plus size={16} />
          Create Event
        </button>
      </div>

      {/* Events List */}
      {events.length > 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="divide-y divide-gray-100">
            {events.map(event => (
              <div
                key={event.id}
                className="px-5 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => onNavigate('eventdetail', { eventId: event.id, redirectTo: 'professordashboard', redirectData: {} })}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                    <Calendar size={20} className="text-[#FF0000]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{event.title}</p>
                    <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                      <span className="flex items-center gap-1"><Clock size={12} />{formatDate(event.date_time)}</span>
                      {event.location && <span className="truncate max-w-[150px]">{event.location}</span>}
                      {event.registration_count !== undefined && event.registration_count > 0 && (
                        <span className="flex items-center gap-1"><Users size={12} />{event.registration_count}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                  {event.status === 'upcoming' ? (
                    <span className="px-2.5 py-1 rounded-full bg-green-50 text-green-600 border border-green-200 text-xs font-medium">Upcoming</span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-gray-50 text-gray-500 border border-gray-200 text-xs font-medium">Past</span>
                  )}
                  <ExternalLink size={14} className="text-gray-400" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-50 flex items-center justify-center">
            <Calendar size={28} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">No events yet</h3>
          <p className="text-gray-500 text-sm mb-6 max-w-md mx-auto">Create an event to engage with students and the university community.</p>
          <button
            onClick={() => onNavigate('createevent')}
            className="glow-button relative inline-flex items-center gap-2 px-6 py-2.5 bg-transparent text-[#FF0000] border-2 border-[#FF0000] rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-[#FF0000] hover:text-white shadow-sm hover:shadow-lg hover:shadow-red-500/30 transition-all duration-200 overflow-hidden active:scale-[0.98]"
          >
            <Plus size={16} />
            Create Your First Event
          </button>
        </div>
      )}
    </div>
  );
};
