import React, { useState, useEffect } from 'react';
import {
  Users, Search, MessageSquare, Target, X,
  Send, BookmarkPlus, Bookmark, Eye, GraduationCap, Award, Trophy,
  MapPin, Filter, RefreshCw, Plus, Trash2, Edit3
} from 'lucide-react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import recruiterService, {
  Candidate, CandidateDetail, SavedCandidate, PipelineStage,
  DashboardStats, PipelineStats, Conversation, RecruiterMessage as RecruiterMessageType
} from '../../../services/recruiterService';

interface RecruiterDashboardProps {
  onNavigate: (page: PageType, data?: any) => void;
}

type TabType = 'overview' | 'candidates' | 'pipeline' | 'messages';

const STAGE_COLORS: Record<string, string> = {
  sourced: 'bg-blue-50 text-blue-600 border border-blue-200',
  contacted: 'bg-purple-50 text-purple-600 border border-purple-200',
  screening: 'bg-yellow-50 text-yellow-600 border border-yellow-200',
  interview: 'bg-orange-50 text-orange-600 border border-orange-200',
  offer: 'bg-green-50 text-green-600 border border-green-200',
  hired: 'bg-emerald-50 text-emerald-600 border border-emerald-200',
  rejected: 'bg-red-50 text-red-600 border border-red-200',
  on_hold: 'bg-gray-50 text-gray-500 border border-gray-200',
};

const STAGE_LABELS: Record<string, string> = {
  sourced: 'Sourced', contacted: 'Contacted', screening: 'Screening',
  interview: 'Interview', offer: 'Offer', hired: 'Hired',
  rejected: 'Rejected', on_hold: 'On Hold',
};

const ALL_STAGES: PipelineStage[] = ['sourced', 'contacted', 'screening', 'interview', 'offer', 'hired', 'rejected', 'on_hold'];

const inputClass = "w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all";

export const RecruiterDashboard: React.FC<RecruiterDashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [pipelineStats, setPipelineStats] = useState<PipelineStats | null>(null);

  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [candidateTotal, setCandidateTotal] = useState(0);
  const [candidateSearch, setCandidateSearch] = useState('');
  const [candidateFilters, setCandidateFilters] = useState({ major: '', year_of_study: '', min_gpa: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateDetail | null>(null);
  const [candidateModalOpen, setCandidateModalOpen] = useState(false);

  const [pipeline, setPipeline] = useState<Record<string, SavedCandidate[]>>({});
  const [pipelineLoading, setPipelineLoading] = useState(false);
  const [editingNotes, setEditingNotes] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [thread, setThread] = useState<RecruiterMessageType[]>([]);
  const [messageLoading, setMessageLoading] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [newMessage, setNewMessage] = useState({ candidate_id: '', subject: '', body: '' });
  const [sendingMessage, setSendingMessage] = useState(false);

  useEffect(() => { loadOverviewData(); }, []);

  useEffect(() => {
    if (activeTab === 'candidates') loadCandidates();
    if (activeTab === 'pipeline') loadPipeline();
    if (activeTab === 'messages') loadConversations();
  }, [activeTab]);

  const loadOverviewData = async () => {
    setLoading(true);
    try {
      const [dashStats, pipStats] = await Promise.all([
        recruiterService.getDashboardStats(), recruiterService.getPipelineStats(),
      ]);
      setStats(dashStats); setPipelineStats(pipStats);
    } catch (err) { console.error('Failed to load dashboard data:', err); }
    finally { setLoading(false); }
  };

  const loadCandidates = async () => {
    setCandidateLoading(true);
    try {
      const params: any = { limit: 20 };
      if (candidateSearch) params.search = candidateSearch;
      if (candidateFilters.major) params.major = candidateFilters.major;
      if (candidateFilters.year_of_study) params.year_of_study = candidateFilters.year_of_study;
      if (candidateFilters.min_gpa) params.min_gpa = parseFloat(candidateFilters.min_gpa);
      const result = await recruiterService.browseCandidates(params);
      setCandidates(result.candidates); setCandidateTotal(result.total);
    } catch (err) { console.error('Failed to load candidates:', err); }
    finally { setCandidateLoading(false); }
  };

  const loadPipeline = async () => {
    setPipelineLoading(true);
    try { const result = await recruiterService.getPipeline(); setPipeline(result.stages); }
    catch (err) { console.error('Failed to load pipeline:', err); }
    finally { setPipelineLoading(false); }
  };

  const loadConversations = async () => {
    setMessageLoading(true);
    try { const convs = await recruiterService.getConversations(); setConversations(convs); }
    catch (err) { console.error('Failed to load conversations:', err); }
    finally { setMessageLoading(false); }
  };

  const handleSaveCandidate = async (candidateId: string) => {
    try {
      await recruiterService.saveCandidate(candidateId);
      setCandidates(prev => prev.map(c => c.id === candidateId ? { ...c, is_saved: true } : c));
    } catch (err: any) { console.error('Failed to save candidate:', err); }
  };

  const handleViewCandidate = async (candidateId: string) => {
    try {
      const detail = await recruiterService.getCandidateDetail(candidateId);
      setSelectedCandidate(detail); setCandidateModalOpen(true);
    } catch (err) { console.error('Failed to load candidate detail:', err); }
  };

  const handleStageChange = async (pipelineId: string, newStage: string) => {
    try { await recruiterService.updatePipeline(pipelineId, { pipeline_stage: newStage }); loadPipeline(); }
    catch (err) { console.error('Failed to update stage:', err); }
  };

  const handleSaveNotes = async (pipelineId: string) => {
    try { await recruiterService.updatePipeline(pipelineId, { notes: noteText }); setEditingNotes(null); loadPipeline(); }
    catch (err) { console.error('Failed to save notes:', err); }
  };

  const handleRemoveFromPipeline = async (pipelineId: string) => {
    try { await recruiterService.removeFromPipeline(pipelineId); loadPipeline(); }
    catch (err) { console.error('Failed to remove from pipeline:', err); }
  };

  const handleSelectConversation = async (candidateId: string) => {
    setSelectedConversation(candidateId);
    try { const messages = await recruiterService.getThread(candidateId); setThread(messages); }
    catch (err) { console.error('Failed to load thread:', err); }
  };

  const handleSendMessage = async () => {
    if (!newMessage.candidate_id || !newMessage.subject || !newMessage.body) return;
    setSendingMessage(true);
    try {
      await recruiterService.sendMessage(newMessage.candidate_id, newMessage.subject, newMessage.body);
      setComposeOpen(false); setNewMessage({ candidate_id: '', subject: '', body: '' }); loadConversations();
    } catch (err) { console.error('Failed to send message:', err); }
    finally { setSendingMessage(false); }
  };

  const tabs: { id: TabType; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Overview', icon: Target },
    { id: 'candidates', label: 'Candidates', icon: Users },
    { id: 'pipeline', label: 'Pipeline', icon: Filter },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
  ];

  if (loading && activeTab === 'overview') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <RefreshCw className="animate-spin text-[#FF0000]" size={28} />
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-5 md:pt-16 pb-16 md:pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-px bg-[#FF0000]"></div>
            <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
              Recruiter
            </span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
            Dashboard
          </h1>
          <p className="text-gray-500 text-base font-medium">
            {user?.name || 'Recruiter'}{user?.company_name ? ` — ${user.company_name}` : ''}
          </p>
        </div>

        {/* Tabs */}
        <div className="overflow-x-auto scrollbar-hide rounded-xl bg-gray-100 mb-8">
          <div className="flex p-1">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                    activeTab === tab.id
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Icon size={16} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ==================== OVERVIEW TAB ==================== */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Saved Candidates', value: stats?.saved_count || 0, icon: Users },
                { label: 'Messages Sent', value: stats?.messages_sent || 0, icon: MessageSquare },
                { label: 'Unread Messages', value: stats?.unread_messages || 0, icon: Send },
                { label: 'In Pipeline', value: pipelineStats?.total || 0, icon: Target },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                        <Icon size={24} className="text-[#FF0000]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-2xl text-gray-900 font-normal">{stat.value.toLocaleString()}</p>
                        <p className="text-gray-500 text-sm truncate">{stat.label}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pipeline Summary */}
            {pipelineStats && pipelineStats.total > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h3 className="text-sm font-bold text-gray-900 mb-4">Pipeline Summary</h3>
                <div className="flex rounded-xl overflow-hidden h-6 mb-3">
                  {ALL_STAGES.map(stage => {
                    const count = pipelineStats[stage as keyof PipelineStats] as number || 0;
                    if (count === 0) return null;
                    const pct = (count / pipelineStats.total) * 100;
                    const colors: Record<string, string> = {
                      sourced: 'bg-blue-400', contacted: 'bg-purple-400', screening: 'bg-yellow-400',
                      interview: 'bg-orange-400', offer: 'bg-green-400', hired: 'bg-emerald-500',
                      rejected: 'bg-red-400', on_hold: 'bg-gray-400',
                    };
                    return (
                      <div key={stage} className={`${colors[stage]} transition-all`} style={{ width: `${pct}%` }} title={`${STAGE_LABELS[stage]}: ${count}`} />
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2">
                  {ALL_STAGES.map(stage => {
                    const count = pipelineStats[stage as keyof PipelineStats] as number || 0;
                    if (count === 0) return null;
                    return (
                      <span key={stage} className={`text-xs px-2.5 py-1 rounded-full ${STAGE_COLORS[stage]}`}>
                        {STAGE_LABELS[stage]}: {count}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => setActiveTab('candidates')}
                className="group bg-white rounded-2xl border border-gray-100 p-5 text-left hover:border-[#FF0000]/30 hover:shadow-md transition-all"
              >
                <div className="w-11 h-11 rounded-xl bg-red-50 group-hover:bg-[#FF0000] flex items-center justify-center mb-3 transition-colors">
                  <Search size={22} className="text-[#FF0000] group-hover:text-white transition-colors" />
                </div>
                <h3 className="text-sm font-bold text-gray-900 mb-1">Browse Candidates</h3>
                <p className="text-xs text-gray-500 leading-relaxed">Search and filter candidates by skills, university, and more</p>
              </button>
              <button
                onClick={() => setActiveTab('pipeline')}
                className="group bg-white rounded-2xl border border-gray-100 p-5 text-left hover:border-[#FF0000]/30 hover:shadow-md transition-all"
              >
                <div className="w-11 h-11 rounded-xl bg-red-50 group-hover:bg-[#FF0000] flex items-center justify-center mb-3 transition-colors">
                  <Filter size={22} className="text-[#FF0000] group-hover:text-white transition-colors" />
                </div>
                <h3 className="text-sm font-bold text-gray-900 mb-1">Manage Pipeline</h3>
                <p className="text-xs text-gray-500 leading-relaxed">Track candidates through your hiring stages</p>
              </button>
            </div>
          </div>
        )}

        {/* ==================== CANDIDATES TAB ==================== */}
        {activeTab === 'candidates' && (
          <div>
            {/* Search & Filters */}
            <div className="mb-6 space-y-3">
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search candidates by name or major..."
                    value={candidateSearch}
                    onChange={(e) => setCandidateSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && loadCandidates()}
                    className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all"
                  />
                </div>
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`px-4 py-3 rounded-xl border text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all ${
                    showFilters ? 'bg-[#FF0000] text-white border-[#FF0000]' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <Filter size={15} /> Filters
                </button>
                <button
                  onClick={loadCandidates}
                  className="glow-button relative px-5 py-3 bg-transparent text-[#FF0000] border-2 border-[#FF0000] rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-[#FF0000] hover:text-white shadow-sm hover:shadow-lg hover:shadow-red-500/30 transition-all duration-200 overflow-hidden active:scale-[0.98]"
                >
                  Search
                </button>
              </div>

              {showFilters && (
                <div className="flex flex-wrap gap-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
                  <input type="text" placeholder="Major" value={candidateFilters.major} onChange={(e) => setCandidateFilters(prev => ({ ...prev, major: e.target.value }))} className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm w-40 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10" />
                  <select value={candidateFilters.year_of_study} onChange={(e) => setCandidateFilters(prev => ({ ...prev, year_of_study: e.target.value }))} className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10">
                    <option value="">All Years</option>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                    <option value="Master's">Master's</option>
                    <option value="PhD">PhD</option>
                  </select>
                  <input type="number" step="0.1" min="0" max="4" placeholder="Min GPA" value={candidateFilters.min_gpa} onChange={(e) => setCandidateFilters(prev => ({ ...prev, min_gpa: e.target.value }))} className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm w-28 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10" />
                </div>
              )}
            </div>

            <p className="text-xs text-gray-500 mb-4">{candidateTotal} candidates found</p>

            {/* Candidate Grid */}
            {candidateLoading ? (
              <div className="flex justify-center py-16">
                <RefreshCw className="animate-spin text-[#FF0000]" size={28} />
              </div>
            ) : candidates.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-50 flex items-center justify-center">
                  <Users size={28} className="text-gray-300" />
                </div>
                <p className="text-gray-500 font-medium">No candidates found</p>
                <p className="text-gray-400 text-sm mt-1">Try adjusting your search or filters</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {candidates.map(candidate => (
                  <div key={candidate.id} className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md hover:border-gray-200 transition-all">
                    <div className="flex items-start gap-3 mb-3">
                      <img
                        src={candidate.profile_picture || `https://ui-avatars.com/api/?name=${candidate.name}&background=random`}
                        alt={candidate.name || ''}
                        className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-gray-900 text-sm truncate">{candidate.first_name} {candidate.last_name}</h3>
                        {candidate.university_name && (
                          <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                            <GraduationCap size={12} /> {candidate.university_name}
                          </p>
                        )}
                        {candidate.major && <p className="text-xs text-gray-400">{candidate.major}</p>}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 mb-3">
                      {candidate.year_of_study && (
                        <span className="text-xs bg-red-50 text-[#FF0000] px-2 py-0.5 rounded-full">{candidate.year_of_study}</span>
                      )}
                      {candidate.location && (
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <MapPin size={10} /> {candidate.location}
                        </span>
                      )}
                    </div>

                    {candidate.skills && candidate.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-3">
                        {candidate.skills.slice(0, 4).map((skill, i) => (
                          <span key={i} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{skill}</span>
                        ))}
                        {candidate.skills.length > 4 && (
                          <span className="text-xs text-gray-400">+{candidate.skills.length - 4}</span>
                        )}
                      </div>
                    )}

                    <div className="flex gap-3 text-xs text-gray-400 mb-3">
                      {candidate.badge_count > 0 && <span className="flex items-center gap-1"><Award size={12} /> {candidate.badge_count} badges</span>}
                      {candidate.competition_count > 0 && <span className="flex items-center gap-1"><Trophy size={12} /> {candidate.competition_count} competitions</span>}
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleViewCandidate(candidate.id)}
                        className="flex-1 py-2 text-xs font-bold uppercase tracking-wider bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors flex items-center justify-center gap-1"
                      >
                        <Eye size={14} /> View
                      </button>
                      <button
                        onClick={() => !candidate.is_saved && handleSaveCandidate(candidate.id)}
                        disabled={candidate.is_saved}
                        className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center justify-center gap-1 ${
                          candidate.is_saved
                            ? 'bg-green-50 text-green-600 border border-green-200 cursor-default'
                            : 'bg-red-50 text-[#FF0000] hover:bg-red-100'
                        }`}
                      >
                        {candidate.is_saved ? <><Bookmark size={14} /> Saved</> : <><BookmarkPlus size={14} /> Save</>}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== PIPELINE TAB ==================== */}
        {activeTab === 'pipeline' && (
          <div>
            {pipelineLoading ? (
              <div className="flex justify-center py-16">
                <RefreshCw className="animate-spin text-[#FF0000]" size={28} />
              </div>
            ) : (
              <div className="space-y-6">
                {ALL_STAGES.map(stage => {
                  const stageCards = pipeline[stage] || [];
                  return (
                    <div key={stage}>
                      <div className="flex items-center gap-2 mb-3">
                        <h3 className="text-sm font-bold text-gray-900">{STAGE_LABELS[stage]}</h3>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full ${STAGE_COLORS[stage]}`}>{stageCards.length}</span>
                      </div>

                      {stageCards.length === 0 ? (
                        <div className="py-3 px-4 bg-gray-50 rounded-xl text-sm text-gray-400 text-center border border-dashed border-gray-200">
                          No candidates in this stage
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {stageCards.map((sc: SavedCandidate) => (
                            <div key={sc.id} className="bg-white rounded-2xl border border-gray-100 p-4 hover:shadow-md transition-all">
                              <div className="flex items-start gap-3 mb-2">
                                <img
                                  src={sc.candidate_picture || `https://ui-avatars.com/api/?name=${sc.candidate_name}&background=random`}
                                  alt={sc.candidate_name || ''}
                                  className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-gray-900 text-sm truncate">{sc.candidate_name}</p>
                                  {sc.candidate_university && <p className="text-xs text-gray-500">{sc.candidate_university}</p>}
                                  {sc.candidate_major && <p className="text-xs text-gray-400">{sc.candidate_major}</p>}
                                </div>
                              </div>

                              <div className="mb-2">
                                <select
                                  value={sc.pipeline_stage}
                                  onChange={(e) => handleStageChange(sc.id, e.target.value)}
                                  className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10"
                                >
                                  {ALL_STAGES.map(s => (
                                    <option key={s} value={s}>{STAGE_LABELS[s]}</option>
                                  ))}
                                </select>
                              </div>

                              {editingNotes === sc.id ? (
                                <div className="mb-2">
                                  <textarea
                                    value={noteText}
                                    onChange={(e) => setNoteText(e.target.value)}
                                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs resize-none focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10"
                                    rows={2}
                                    placeholder="Add notes..."
                                    autoFocus
                                  />
                                  <div className="flex gap-2 mt-1">
                                    <button onClick={() => handleSaveNotes(sc.id)} className="text-xs text-[#FF0000] font-bold">Save</button>
                                    <button onClick={() => setEditingNotes(null)} className="text-xs text-gray-400">Cancel</button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  onClick={() => { setEditingNotes(sc.id); setNoteText(sc.notes || ''); }}
                                  className="text-xs text-gray-400 hover:text-gray-600 mb-2 flex items-center gap-1"
                                >
                                  <Edit3 size={10} /> {sc.notes ? sc.notes.substring(0, 50) + (sc.notes.length > 50 ? '...' : '') : 'Add notes'}
                                </button>
                              )}

                              <button
                                onClick={() => handleRemoveFromPipeline(sc.id)}
                                className="text-xs text-red-400 hover:text-red-600 flex items-center gap-1"
                              >
                                <Trash2 size={10} /> Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== MESSAGES TAB ==================== */}
        {activeTab === 'messages' && (
          <div>
            <div className="mb-4">
              <button
                onClick={() => setComposeOpen(true)}
                className="glow-button relative px-5 py-2.5 bg-transparent text-[#FF0000] border-2 border-[#FF0000] rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-[#FF0000] hover:text-white shadow-sm hover:shadow-lg hover:shadow-red-500/30 transition-all duration-200 overflow-hidden active:scale-[0.98] flex items-center gap-2"
              >
                <Plus size={16} /> New Message
              </button>
            </div>

            <div className="flex gap-4 h-[500px]">
              {/* Conversation List */}
              <div className="w-full md:w-1/3 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                <div className="p-3 border-b border-gray-100">
                  <h3 className="text-sm font-bold text-gray-900">Conversations</h3>
                </div>
                <div className="flex-1 overflow-y-auto">
                  {messageLoading ? (
                    <div className="flex justify-center py-8">
                      <RefreshCw className="animate-spin text-[#FF0000]" size={20} />
                    </div>
                  ) : conversations.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-8">No conversations yet</p>
                  ) : (
                    conversations.map(conv => (
                      <button
                        key={conv.candidate_id}
                        onClick={() => handleSelectConversation(conv.candidate_id)}
                        className={`w-full p-3 text-left border-b border-gray-50 hover:bg-gray-50 transition-colors ${
                          selectedConversation === conv.candidate_id ? 'bg-red-50' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <img
                            src={conv.candidate_picture || `https://ui-avatars.com/api/?name=${conv.candidate_name}&background=random`}
                            alt=""
                            className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-gray-900 truncate">{conv.candidate_name}</p>
                              {conv.unread_count > 0 && (
                                <span className="w-5 h-5 bg-[#FF0000] text-white text-[10px] rounded-full flex items-center justify-center flex-shrink-0">
                                  {conv.unread_count}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-400 truncate">{conv.last_message}</p>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Thread View */}
              <div className="hidden md:flex flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex-col">
                {selectedConversation ? (
                  <>
                    <div className="p-3 border-b border-gray-100">
                      <h3 className="text-sm font-bold text-gray-900">
                        {conversations.find(c => c.candidate_id === selectedConversation)?.candidate_name || 'Messages'}
                      </h3>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                      {thread.map(msg => (
                        <div key={msg.id} className="bg-red-50 rounded-xl p-3 max-w-[80%]">
                          <p className="text-xs font-bold text-gray-700 mb-1">{msg.subject}</p>
                          <p className="text-sm text-gray-600">{msg.body}</p>
                          <p className="text-[10px] text-gray-400 mt-1">
                            {new Date(msg.created_at).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center flex-1 text-gray-400 text-sm">
                    Select a conversation to view messages
                  </div>
                )}
              </div>
            </div>

            {/* Compose Modal */}
            {composeOpen && (
              <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl w-full max-w-md p-6 border border-gray-100 shadow-xl">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900">New Message</h3>
                    <button onClick={() => setComposeOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                      <X size={20} />
                    </button>
                  </div>
                  <div className="space-y-3">
                    <input type="text" placeholder="Candidate ID (from pipeline)" value={newMessage.candidate_id} onChange={(e) => setNewMessage(prev => ({ ...prev, candidate_id: e.target.value }))} className={inputClass} />
                    <input type="text" placeholder="Subject" value={newMessage.subject} onChange={(e) => setNewMessage(prev => ({ ...prev, subject: e.target.value }))} className={inputClass} />
                    <textarea placeholder="Message body..." value={newMessage.body} onChange={(e) => setNewMessage(prev => ({ ...prev, body: e.target.value }))} className={`${inputClass} resize-none`} rows={4} />
                    <button
                      onClick={handleSendMessage}
                      disabled={sendingMessage || !newMessage.candidate_id || !newMessage.subject || !newMessage.body}
                      className="w-full py-2.5 bg-[#FF0000] text-white rounded-xl text-sm font-bold hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {sendingMessage ? <RefreshCw size={16} className="animate-spin" /> : <Send size={16} />}
                      {sendingMessage ? 'Sending...' : 'Send Message'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Candidate Detail Modal */}
        {candidateModalOpen && selectedCandidate && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-6 border border-gray-100 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Candidate Profile</h3>
                <button onClick={() => setCandidateModalOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                  <X size={20} />
                </button>
              </div>

              <div className="flex items-center gap-4 mb-4">
                <img
                  src={selectedCandidate.profile_picture || `https://ui-avatars.com/api/?name=${selectedCandidate.name}&background=random`}
                  alt=""
                  className="w-16 h-16 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h4 className="text-lg font-bold text-gray-900">{selectedCandidate.first_name} {selectedCandidate.last_name}</h4>
                  {selectedCandidate.university_name && (
                    <p className="text-sm text-gray-500 flex items-center gap-1"><GraduationCap size={14} /> {selectedCandidate.university_name}</p>
                  )}
                  {selectedCandidate.major && <p className="text-sm text-gray-500">{selectedCandidate.major} {selectedCandidate.year_of_study && `— ${selectedCandidate.year_of_study}`}</p>}
                </div>
              </div>

              {selectedCandidate.bio && (
                <div className="mb-4">
                  <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Bio</h5>
                  <p className="text-sm text-gray-700">{selectedCandidate.bio}</p>
                </div>
              )}

              {selectedCandidate.gpa && (
                <div className="mb-4">
                  <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">GPA</h5>
                  <p className="text-sm text-gray-700">{selectedCandidate.gpa}</p>
                </div>
              )}

              {selectedCandidate.skills && selectedCandidate.skills.length > 0 && (
                <div className="mb-4">
                  <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Skills</h5>
                  <div className="flex flex-wrap gap-1">
                    {selectedCandidate.skills.map((skill, i) => (
                      <span key={i} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">{skill}</span>
                    ))}
                  </div>
                </div>
              )}

              {selectedCandidate.career_goals && (
                <div className="mb-4">
                  <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Career Goals</h5>
                  <p className="text-sm text-gray-700">{selectedCandidate.career_goals}</p>
                </div>
              )}

              {selectedCandidate.work_experience && selectedCandidate.work_experience.length > 0 && (
                <div className="mb-4">
                  <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Work Experience</h5>
                  <div className="space-y-2">
                    {selectedCandidate.work_experience.map((we, i) => (
                      <div key={i} className="p-3 bg-gray-50 rounded-xl">
                        <p className="text-sm font-medium text-gray-900">{we.position}</p>
                        <p className="text-xs text-gray-500">{we.company}</p>
                        {we.description && <p className="text-xs text-gray-400 mt-1">{we.description}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedCandidate.badges && selectedCandidate.badges.length > 0 && (
                <div className="mb-4">
                  <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Badges ({selectedCandidate.badges.length})</h5>
                  <div className="flex flex-wrap gap-2">
                    {selectedCandidate.badges.map((badge, i) => (
                      <span key={i} className="text-xs bg-red-50 text-[#FF0000] px-2 py-1 rounded-full flex items-center gap-1 border border-red-200">
                        <Award size={12} /> {badge.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                <button
                  onClick={() => { if (!selectedCandidate.is_saved) handleSaveCandidate(selectedCandidate.id); }}
                  disabled={selectedCandidate.is_saved}
                  className={`flex-1 py-2.5 text-sm font-bold rounded-xl flex items-center justify-center gap-1 transition-all ${
                    selectedCandidate.is_saved
                      ? 'bg-green-50 text-green-600 border border-green-200'
                      : 'bg-[#FF0000] text-white hover:bg-red-600'
                  }`}
                >
                  {selectedCandidate.is_saved ? <><Bookmark size={14} /> Saved</> : <><BookmarkPlus size={14} /> Save to Pipeline</>}
                </button>
                <button
                  onClick={() => {
                    setNewMessage(prev => ({ ...prev, candidate_id: selectedCandidate.id }));
                    setCandidateModalOpen(false); setComposeOpen(true); setActiveTab('messages');
                  }}
                  className="flex-1 py-2.5 text-sm font-bold bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 flex items-center justify-center gap-1 transition-colors"
                >
                  <MessageSquare size={14} /> Message
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
