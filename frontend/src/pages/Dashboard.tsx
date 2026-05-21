import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { io, Socket } from 'socket.io-client';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Activity, CheckCircle2, Circle, Bell, Users, BookOpen, TrendingUp, BarChart3 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '../components/NotificationToast';
import axios from 'axios';
import clsx from 'clsx';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] as const }
});

const Dashboard = () => {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);

  const [myHubs, setMyHubs] = useState<any[]>([]);
  const [activeGroup, setActiveGroup] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [groupMembers, setGroupMembers] = useState<any[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [alertingMemberId, setAlertingMemberId] = useState<string | null>(null);

  // To silence the unused variable warning for socket
  socket;

  useEffect(() => {

  }, [user]);

  useEffect(() => {
    if (!user?.token) return;
    const interval = setInterval(async () => {
      try {
        await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/me`, {
           headers: { Authorization: `Bearer ${user.token}` }
        });

      } catch (e) {}
    }, 5000);
    return () => clearInterval(interval);
  }, [user?.token]);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/groups`, {
          headers: { Authorization: `Bearer ${user?.token}` }
        });
        const hubs = res.data.filter((g: any) => g.members.some((m: any) => m._id === user?._id || m === user?._id));
        setMyHubs(hubs);
        if (hubs.length > 0) {
          const lastActive = localStorage.getItem('lastActiveGroupId');
          const defaultHub = hubs.find((h: any) => h._id === lastActive) || hubs[hubs.length - 1];
          setActiveGroup(defaultHub);
          setGroupMembers(defaultHub.members);
          setIsAdmin(defaultHub.createdBy === user?._id || defaultHub.admins?.includes(user?._id));
          setSelectedMemberId(user?._id || null);
        }
      } catch (e) {}
    };
    if (user?.token) fetchGroups();
  }, [user]);

  const loadLatestSession = async () => {
    if (!activeGroup) return;
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/sessions/group/${activeGroup._id}`, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      if(res.data && res.data.length > 0) {
        const latestSession = res.data[res.data.length - 1];
        setTopics((latestSession.topics || []).map((t: any, idx: number) => ({
           id: t._id || t.id || idx.toString(),
           title: t.title,
           desc: t.description || t.desc,
           priority: t.priority,
           assignee: t.assignee || 'Unassigned',
           status: t.status || 'PENDING'
        })));
      } else {
        setTopics([]);
      }
    } catch(e) {
        setTopics([]);
    }
  };

  useEffect(() => {
    if(user?.token && activeGroup) loadLatestSession();
  }, [user, activeGroup]);

  useEffect(() => {
    if (!activeGroup) return;
    const newSocket = io((import.meta.env.VITE_API_URL || 'http://localhost:5000'));
    setSocket(newSocket);

    newSocket.on('connect', () => {
      newSocket.emit('join_group', activeGroup._id);
    });

    newSocket.on('plan_synced', (session: any) => {
       if (session.groupId === activeGroup._id) {
          setTopics((session.topics || []).map((t: any, idx: number) => ({
             id: t._id || t.id || idx.toString(),
             title: t.title,
             desc: t.description || t.desc,
             priority: t.priority,
             assignee: t.assignee || 'Unassigned',
             status: t.status || 'PENDING'
          })));
       }
    });

    return () => { newSocket.close(); };
  }, [activeGroup]);

  const syncTopicsToServer = async (newTopics: any[], successMessage?: string) => {
    if (!activeGroup) return;
    try {
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/sessions/group/${activeGroup._id}`, { topics: newTopics, actionMsg: successMessage }, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      if (successMessage) toast(successMessage, 'success');
    } catch (err) {
      toast('Failed to sync changes.', 'error');
    }
  };

  const alertMember = async (memberId: string, memberName: string) => {
    setAlertingMemberId(memberId);
    try {
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/notifications/alert`, { memberId, memberName }, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      toast(`Alert sent to ${memberName}!`, 'success');
    } catch (err) {
      toast('Failed to send alert.', 'error');
    }
    setTimeout(() => setAlertingMemberId(null), 1000);
  };

  // --- Computed Analytics ---
  const totalTopics = topics.length;
  const assignedTopics = topics.filter(t => t.assignee !== 'Unassigned').length;
  const completedTopics = topics.filter(t => t.status === 'COMPLETED').length;
  const pendingTopics = totalTopics - completedTopics;
  const overallProgress = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  // Per-member stats for admin
  const memberStats = groupMembers.map((m: any) => {
    const mTopics = topics.filter(t => t.assignee === m.name);
    const mCompleted = mTopics.filter(t => t.status === 'COMPLETED').length;
    return {
      ...m,
      total: mTopics.length,
      completed: mCompleted,
      progress: mTopics.length > 0 ? Math.round((mCompleted / mTopics.length) * 100) : 0
    };
  });

  // Build chart data: per-member completion breakdown
  const chartData = memberStats.length > 0 
    ? memberStats.map((m: any) => ({ name: m.name.split(' ')[0], Completed: m.completed, Pending: m.total - m.completed, Total: m.total }))
    : [{ name: user?.name?.split(' ')[0] || 'You', Completed: completedTopics, Pending: pendingTopics, Total: totalTopics }];

  return (
    <motion.div 
      className="flex flex-col gap-8 mt-6 pb-20"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      
      {/* Header */}
      <motion.div {...fadeUp(0)} className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white mb-2">AI Insights</h1>
          <p className="text-muted text-sm max-w-2xl">Real-time breakdown of your learning velocity, topic completion, and squad performance analytics.</p>
        </div>
        
        {myHubs && myHubs.length > 0 && (
           <div className="flex items-center gap-3 bg-white bg-opacity-5 p-2 rounded-xl border border-white border-opacity-10 shadow-glass">
              <span className="text-xs font-bold text-muted uppercase tracking-wider pl-2">Active Hub:</span>
              <select 
                 value={activeGroup?._id || ''} 
                 onChange={(e) => {
                    const selected = myHubs.find((h: any) => h._id === e.target.value);
                    if (selected) {
                       setActiveGroup(selected);
                       setGroupMembers(selected.members);
                       setIsAdmin(selected.createdBy === user?._id || selected.admins?.includes(user?._id));
                       localStorage.setItem('lastActiveGroupId', selected._id);
                    }
                 }}
                 className="bg-[#0a0d14] border border-white border-opacity-10 text-white text-sm rounded-lg focus:ring-primary focus:border-primary p-2 outline-none font-medium cursor-pointer"
              >
                 {myHubs.map((h: any) => <option key={h._id} value={h._id}>{h.name}</option>)}
              </select>
           </div>
        )}
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Completion Analytics Chart */}
        <motion.div className="md:col-span-2 glass-panel p-8 relative overflow-hidden group" {...fadeUp(0.05)}>
          <div className="absolute inset-0 bg-gradient-to-r from-primary to-transparent opacity-5"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div>
              <p className="text-xs font-bold text-secondary tracking-widest uppercase mb-2">Completion Analytics</p>
              <h2 className="text-4xl font-display font-bold flex items-baseline">
                {overallProgress}<span className="text-xl text-muted font-normal">% done</span>
              </h2>
              <p className="text-sm flex items-center gap-2 mt-2 text-gray-300">
                <Activity size={14} className="text-primary"/> {topics.length > 0 ? `Tracking ${topics.length} topics across ${memberStats.length || 1} member${memberStats.length !== 1 ? 's' : ''}` : 'No plan generated yet'}
              </p>
            </div>
            <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-wider">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#9b72ff]"></span>Completed</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#00f0ff]"></span>Pending</span>
            </div>
          </div>
          <div className="h-44 w-full mt-2 relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9b72ff" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#9b72ff" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="gradPending" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00f0ff" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#00f0ff" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#12151e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                  labelStyle={{ color: '#9b72ff', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="Completed" stroke="#9b72ff" strokeWidth={2.5} fill="url(#gradCompleted)" dot={{ r: 4, fill: '#9b72ff', strokeWidth: 0 }} activeDot={{ r: 6, stroke: '#9b72ff', strokeWidth: 2, fill: '#12151e' }} />
                <Area type="monotone" dataKey="Pending" stroke="#00f0ff" strokeWidth={2.5} fill="url(#gradPending)" dot={{ r: 4, fill: '#00f0ff', strokeWidth: 0 }} activeDot={{ r: 6, stroke: '#00f0ff', strokeWidth: 2, fill: '#12151e' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Group Pulse Analytics */}
        <motion.div className="glass-panel p-6 flex flex-col gap-5" {...fadeUp(0.1)}>
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 size={18} className="text-accent" />
            <span className="text-xs font-bold uppercase tracking-wider text-accent">Group Pulse</span>
          </div>
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary bg-opacity-15 flex items-center justify-center"><BookOpen size={18} className="text-primary" /></div>
                <div><p className="text-xs text-muted">Total Topics</p><p className="text-lg font-bold">{totalTopics}</p></div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-secondary bg-opacity-15 flex items-center justify-center"><Users size={18} className="text-secondary" /></div>
                <div><p className="text-xs text-muted">Assigned</p><p className="text-lg font-bold">{assignedTopics}</p></div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#10b981] bg-opacity-15 flex items-center justify-center"><CheckCircle2 size={18} className="text-[#10b981]" /></div>
                <div><p className="text-xs text-muted">Completed</p><p className="text-lg font-bold text-[#10b981]">{completedTopics}</p></div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500 bg-opacity-15 flex items-center justify-center"><TrendingUp size={18} className="text-amber-400" /></div>
                <div><p className="text-xs text-muted">Pending</p><p className="text-lg font-bold text-amber-400">{pendingTopics}</p></div>
              </div>
            </div>
          </div>
          {/* Overall Progress */}
          <div className="mt-auto pt-4 border-t border-white border-opacity-10">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs text-muted font-bold uppercase tracking-wider">Overall Progress</span>
              <span className="text-lg font-display font-bold text-primary">{overallProgress}%</span>
            </div>
            <div className="h-2 w-full bg-[#0a0d14] rounded-full overflow-hidden border border-white border-opacity-5">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${overallProgress}%` }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-primary to-accent shadow-neon-primary"
              ></motion.div>
            </div>
          </div>
        </motion.div>

        {/* Admin: Squad Overview with Alert Buttons */}
        {isAdmin && (
          <motion.div className="glass-panel p-6 flex flex-col gap-4" {...fadeUp(0.15)}>
            <div className="flex items-center gap-2 mb-1">
              <Users size={18} className="text-secondary" />
              <span className="text-xs font-bold uppercase tracking-wider text-secondary">Squad Overview</span>
            </div>
            <div className="flex flex-col gap-3 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
              <AnimatePresence>
                {memberStats.map((m: any, i: number) => (
                  <motion.div 
                    key={m._id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="flex items-center gap-3 p-3 rounded-xl bg-surface border border-white border-opacity-5 hover:bg-white hover:bg-opacity-5 transition-all"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-[10px] font-bold shadow-glass flex-shrink-0">
                      {m.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate">{m.name} {m._id === user?._id && <span className="text-muted">(You)</span>}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex-1 h-1 bg-white bg-opacity-10 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${m.progress}%` }}
                            transition={{ duration: 0.5, delay: i * 0.06 }}
                            className={clsx("h-full rounded-full", m.progress === 100 ? "bg-[#10b981]" : "bg-gradient-to-r from-primary to-secondary")}
                          ></motion.div>
                        </div>
                        <span className="text-[10px] font-bold text-muted w-8 text-right">{m.progress}%</span>
                      </div>
                    </div>
                    {m._id !== user?._id && (
                      <button
                        onClick={() => alertMember(m._id, m.name)}
                        disabled={alertingMemberId === m._id}
                        className={clsx(
                          "flex-shrink-0 p-1.5 rounded-lg transition-all",
                          alertingMemberId === m._id 
                            ? "bg-amber-500 bg-opacity-20 text-amber-400 animate-pulse" 
                            : "bg-white bg-opacity-5 text-muted hover:text-amber-400 hover:bg-amber-500 hover:bg-opacity-10"
                        )}
                        title={`Alert ${m.name}`}
                      >
                        <Bell size={14} />
                      </button>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* Member Performance Interactive Checklist */}
        <motion.div className={clsx("glass-panel p-8 flex flex-col gap-6 min-h-[400px]", isAdmin ? "md:col-span-2" : "md:col-span-3")} {...fadeUp(0.2)}>
           <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white border-opacity-10 pb-4 gap-4">
             <h3 className="text-xl font-display font-semibold">Member Performance</h3>
             {isAdmin && (
                <div className="flex flex-wrap gap-2">
                   {groupMembers.map((m: any) => (
                      <button
                        key={m._id}
                        onClick={() => setSelectedMemberId(m._id)}
                        className={clsx("text-xs font-bold px-3 py-1.5 rounded-full transition-all", selectedMemberId === m._id ? "bg-primary text-white shadow-neon-primary" : "bg-white bg-opacity-5 text-muted hover:bg-opacity-10")}
                      >
                         {m.name.split(' ')[0]} {m._id === user?._id && '(You)'}
                      </button>
                   ))}
                </div>
             )}
           </div>

           {(() => {
              const selectedName = groupMembers.find((m: any) => m._id === selectedMemberId)?.name || user?.name;
              const memberTopics = topics.filter(t => t.assignee === selectedName);
              const completedCount = memberTopics.filter(t => t.status === 'COMPLETED').length;
              const progressPercentage = memberTopics.length > 0 ? Math.round((completedCount / memberTopics.length) * 100) : 0;
              
              return (
                 <div className="flex flex-col gap-6 mt-2">
                    {/* Progress Bar */}
                    <div className="flex flex-col gap-2">
                       <div className="flex justify-between items-end">
                          <span className="text-sm font-semibold text-gray-300">Completion Mastery</span>
                          <motion.span 
                            key={progressPercentage}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="text-2xl font-display font-bold text-primary"
                          >{progressPercentage}%</motion.span>
                       </div>
                       <div className="h-2 w-full bg-[#0a0d14] rounded-full overflow-hidden border border-white border-opacity-5">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${progressPercentage}%` }}
                            transition={{ duration: 0.5 }}
                            className={clsx("h-full rounded-full", progressPercentage === 100 ? "bg-gradient-to-r from-[#10b981] to-[#34d399] shadow-[0_0_12px_rgba(16,185,129,0.5)]" : "bg-gradient-to-r from-secondary to-primary shadow-neon-primary")}
                          ></motion.div>
                       </div>
                    </div>

                    {/* Topics Checklist */}
                    <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-2 mt-4">
                       {memberTopics.length === 0 ? (
                          <div className="text-center py-8 text-muted italic text-sm">No topics assigned yet.</div>
                       ) : (
                          <AnimatePresence>
                            {memberTopics.map((topic, i) => (
                               <motion.div 
                                 key={topic.id}
                                 initial={{ opacity: 0, y: 12 }}
                                 animate={{ opacity: 1, y: 0 }}
                                 exit={{ opacity: 0, y: -12 }}
                                 transition={{ delay: i * 0.04 }}
                                 className={clsx("flex items-center gap-4 p-4 rounded-xl border transition-all cursor-pointer", topic.status === 'COMPLETED' ? "bg-primary bg-opacity-10 border-primary border-opacity-30" : "bg-surface border-white border-opacity-5 hover:bg-white hover:bg-opacity-5")}
                                 onClick={() => {
                                    const isCompleted = topic.status === 'COMPLETED';
                                    const newStatus = isCompleted ? 'IN_PROGRESS' : 'COMPLETED';
                                    const newTopics = topics.map(t => t.id === topic.id ? { ...t, status: newStatus } : t);
                                    setTopics(newTopics);
                                    syncTopicsToServer(newTopics, isCompleted ? 'Marked as Needs Review' : 'Topic Completed!');
                                 }}
                               >
                                 <div className={clsx("transition-colors", topic.status === 'COMPLETED' ? "text-primary shadow-[0_0_10px_rgba(155,114,255,0.5)] rounded-full" : "text-muted")}>
                                   {topic.status === 'COMPLETED' ? <CheckCircle2 size={24} /> : <Circle size={24} />}
                                 </div>
                                 <div className="flex-1 flex flex-col">
                                   <span className={clsx("font-semibold transition-all", topic.status === 'COMPLETED' ? "text-white line-through opacity-70" : "text-gray-200")}>{topic.title}</span>
                                   <span className="text-[10px] text-muted font-bold uppercase tracking-widest mt-1">{topic.priority} Priority</span>
                                 </div>
                               </motion.div>
                            ))}
                          </AnimatePresence>
                       )}
                    </div>
                 </div>
              );
           })()}
        </motion.div>

      </div>
    </motion.div>
  );
};


export default Dashboard;
