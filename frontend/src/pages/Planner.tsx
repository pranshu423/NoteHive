import { useState, useEffect, useRef } from 'react';
import { UploadCloud, RefreshCw, TrendingUp, User as UserIcon, Trash2, X } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import clsx from 'clsx';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '../components/NotificationToast';
import { io } from 'socket.io-client';

// Quick global lexical cache for React Router tab-switching persistence without over-engineering Contexts
let globalCachedFile: File | null = null;
let globalCachedFileName: string = '';

const Planner = () => {
  const { user } = useAuth();
  const [syllabus] = useState('');
  const [file, setFile] = useState<File | null>(globalCachedFile);
  const [fileNameDisplay, setFileNameDisplay] = useState(globalCachedFileName);
  const [loading, setLoading] = useState(false);
  const [topics, setTopics] = useState<any[]>([]);
  const [efficiency, setEfficiency] = useState(0);

  const [activeGroup, setActiveGroup] = useState<string>('');
  const [groupMembers, setGroupMembers] = useState<any[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [filterMemberName, setFilterMemberName] = useState<string | null>(null);
  const [typingUsers, setTypingUsers] = useState<{[topicId: string]: string}>({});
  const [groupAdmins, setGroupAdmins] = useState<string[]>([]);
  const [myHubs, setMyHubs] = useState<any[]>([]);
  const socketRef = useRef<any>(null);
  const saveTimeoutRef = useRef<any>(null);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/groups`, {
          headers: { Authorization: `Bearer ${user?.token}` }
        });
        const hubs = res.data.filter((g: any) => g.members.some((m: any) => m._id === user?._id || m === user?._id));
        setMyHubs(hubs);
      } catch (e) {}
    };
    if (user?.token) fetchGroups();
  }, [user]);

  useEffect(() => {
     if (myHubs.length > 0 && activeGroup) {
        const current = myHubs.find(h => h._id === activeGroup);
        if (current) {
           setGroupMembers(current.members);
           setGroupAdmins(current.admins || []);
        } else {
           const lastActive = localStorage.getItem('lastActiveGroupId');
           const defaultHub = myHubs.find((h: any) => h._id === lastActive) || myHubs[myHubs.length - 1];
           setActiveGroup(defaultHub._id);
        }
     } else if (myHubs.length > 0 && !activeGroup) {
        const lastActive = localStorage.getItem('lastActiveGroupId');
        const defaultHub = myHubs.find((h: any) => h._id === lastActive) || myHubs[myHubs.length - 1];
        setActiveGroup(defaultHub._id);
     }
  }, [myHubs, activeGroup]);

  const loadLatestSession = async () => {
    if (!activeGroup) return;
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/sessions/group/${activeGroup}`, {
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
           status: t.status || 'PENDING',
           notes: t.notes || ''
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
    const socket = io((import.meta.env.VITE_API_URL || 'http://localhost:5000'));
    socket.emit('join_group', activeGroup);
    socket.on('plan_synced', (session: any) => {
       if (session.groupId === activeGroup) {
          setTopics((session.topics || []).map((t: any, idx: number) => ({
             id: t._id || t.id || idx.toString(),
             title: t.title,
             desc: t.description || t.desc,
             priority: t.priority,
             assignee: t.assignee || 'Unassigned',
             status: t.status || 'PENDING',
             notes: t.notes || ''
          })));
       }
    });
    socket.on('user_typing_broadcast', (data: any) => {
       if (data.groupId === activeGroup) {
          setTypingUsers(prev => ({ ...prev, [data.topicId]: data.userName }));
          setTimeout(() => {
             setTypingUsers(prev => {
                const next = { ...prev };
                if (next[data.topicId] === data.userName) delete next[data.topicId];
                return next;
             });
          }, 3000);
       }
    });
    socketRef.current = socket;
    return () => { 
       socket.disconnect(); 
       socketRef.current = null;
    };
  }, [activeGroup]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
     if (e.target.files && e.target.files[0]) {
       const selectedFile = e.target.files[0];
       setFile(selectedFile);
       setFileNameDisplay(selectedFile.name);
       globalCachedFile = selectedFile;
       globalCachedFileName = selectedFile.name;
     }
  };

  const removePlan = async () => {
    if (!activeGroup) {
      alert('No active group to remove plan from.');
      return;
    }
    if (!confirm('Are you sure you want to remove the current plan? This will clear all topics and reset your AI Insights.')) return;
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/sessions/group/${activeGroup}`, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      setTopics([]);

      setEfficiency(0);
      setFile(null);
      setFileNameDisplay('');
      globalCachedFile = null;
      globalCachedFileName = '';
      toast('Plan removed successfully.', 'success');
    } catch (err: any) {
      toast(err?.response?.data?.message || 'Failed to remove plan.', 'error');
    }
  };

  const generatePlan = async () => {
    setLoading(true);
    setEfficiency(0);
    setTopics([]); // Clear old topics before generating new ones
    
    // Simulate parsing load
    const interval = setInterval(() => {
      setEfficiency(prev => {
        if (prev >= 98) {
          clearInterval(interval);
          return 98;
        }
        return prev + 5;
      });
    }, 100);

    try {
      if (!activeGroup) {
         clearInterval(interval);
         setEfficiency(0);
         setLoading(false);
         toast("Please create or join a Hub from the Explore Groups tab before generating a plan!", 'error');
         return;
      }
      if (!file) {
         clearInterval(interval);
         setEfficiency(0);
         setLoading(false);
         toast("Please upload a syllabus file to generate an AI plan!", 'error');
         return;
      }

      const formData = new FormData();
      formData.append('groupId', activeGroup);
      if (file) {
        formData.append('file', file);
      } else {
        formData.append('syllabusText', syllabus || 'dummy context');
      }

      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/sessions/plan`, 
        formData,
        { 
          headers: { 
            Authorization: `Bearer ${user?.token}`, 
            'Content-Type': 'multipart/form-data' 
          }
        }
      );
      
      setTimeout(() => {
        clearInterval(interval);
        setEfficiency(100);
        if (res.data && res.data.topics && res.data.topics.length > 0) {
          setTopics(res.data.topics.map((t: any, idx: number) => ({
            id: idx.toString(),
            title: t.title,
            desc: t.description,
            priority: t.priority,
            assignee: 'Unassigned',
            status: 'PENDING',
            notes: ''
          })));

          toast('AI Plan generated successfully!', 'success');
        } else {
          toast("Couldn't extract solid topics from this file. Please ensure it has readable text.", 'error');
        }
        setLoading(false);
      }, 2000); // Artificial delay to show animation

    } catch (err: any) {
      console.error(err);
      clearInterval(interval);
      setEfficiency(0);
      setLoading(false);
      toast(err?.response?.data?.message || 'Failed to generate plan.', 'error');
    }
  };

  const syncTopicsToServer = async (newTopics: any[], successMessage?: string) => {
    if (!activeGroup) return;
    try {
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/sessions/group/${activeGroup}`, { topics: newTopics, actionMsg: successMessage }, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      if (successMessage) toast(successMessage, 'success');
    } catch (err) {
      toast('Failed to sync plan changes.', 'error');
    }
  };

  const getPriorityColor = (p: string) => {
    switch(p) {
      case 'CRUCIAL': return 'text-secondary bg-secondary border-secondary';
      case 'HIGH': return 'text-primary bg-primary border-primary';
      case 'MEDIUM': return 'text-gray-300 bg-gray-500 border-gray-500';
      default: return 'text-muted bg-muted border-muted';
    }
  };

  const completedTopicsCount = topics.filter(t => t.status === 'COMPLETED').length;
  const totalTopicsCount = topics.length;
  const computedMastery = totalTopicsCount > 0 ? Math.round((completedTopicsCount / totalTopicsCount) * 100) : 0;

  return (
    <div className="flex flex-col gap-8 mt-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-display font-bold text-white mb-2">
            Neural <span className="text-primary italic font-light drop-shadow-[0_0_15px_rgba(155,114,255,0.5)]">Session</span>Planner
          </h1>
          <p className="text-muted text-sm max-w-2xl">Syllabus-to-Strategy transformation. Distribute topics, track mastery, and sync with your squad in real-time.</p>
        </div>
        
        {myHubs.length > 0 && (
           <div className="flex items-center gap-3 bg-white bg-opacity-5 p-2 rounded-xl border border-white border-opacity-10 shadow-glass">
              <span className="text-xs font-bold text-muted uppercase tracking-wider pl-2">Active Hub:</span>
              <select 
                 value={activeGroup} 
                 onChange={(e) => {
                    setActiveGroup(e.target.value);
                    localStorage.setItem('lastActiveGroupId', e.target.value);
                 }}
                 className="bg-[#0a0d14] border border-white border-opacity-10 text-white text-sm rounded-lg focus:ring-primary focus:border-primary p-2 outline-none font-medium cursor-pointer"
              >
                 {myHubs.map((h: any) => <option key={h._id} value={h._id}>{h.name}</option>)}
              </select>
           </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column */}
        <div className="flex flex-col gap-6">
          
          {/* Smart Scheduler Setup */}
          <div className="glass-panel p-6">
            <h3 className="flex items-center gap-2 font-display font-bold text-lg mb-6">
              <span className="text-secondary"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></span>
              Smart Scheduler
            </h3>
            
            <p className="text-xs font-bold text-muted uppercase tracking-wider mb-3">Upload Syllabus</p>
            <label className="border border-dashed border-white border-opacity-20 rounded-xl p-8 flex flex-col items-center justify-center bg-white bg-opacity-5 hover:bg-opacity-10 transition-colors cursor-pointer mb-6 group text-center w-full relative">
               <input 
                 type="file" 
                 accept=".pdf,.txt" 
                 className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                 onChange={handleFileUpload}
               />
               <UploadCloud size={32} className={clsx("transition-colors mb-3", fileNameDisplay ? "text-secondary" : "text-primary group-hover:text-secondary")} />
               <p className="font-semibold text-sm">{fileNameDisplay || "Drop PDF or paste link"}</p>
               <p className="text-xs text-muted mt-1">{fileNameDisplay ? "Ready to parse" : "AI will parse structure & goals"}</p>
            </label>

            <div className="flex justify-between text-sm font-bold mb-2">
              <span className="text-muted">Parsing Efficiency</span>
              <span className="text-secondary">{efficiency}%</span>
            </div>
            <div className="h-1.5 w-full bg-surface rounded-full overflow-hidden mb-6">
              <div className="h-full bg-gradient-to-r from-primary to-secondary shadow-neon-secondary transition-all duration-300" style={{ width: `${efficiency}%` }}></div>
            </div>

            <button 
              onClick={generatePlan}
              disabled={loading}
              className="w-full bg-primary hover:bg-[#8b5cf6] text-white py-4 rounded-full font-bold shadow-neon-primary transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? <RefreshCw className="animate-spin" size={18} /> : null}
              {loading ? 'Processing...' : 'Generate AI Plan'}
            </button>

            {topics.length > 0 && groupAdmins.includes(user?._id as string) && (
              <button 
                onClick={removePlan}
                className="w-full mt-3 bg-transparent border border-danger text-danger hover:bg-danger hover:text-white py-3 rounded-full font-bold transition-all flex items-center justify-center gap-2"
              >
                <Trash2 size={16} />
                Remove Current Plan
              </button>
            )}
          </div>

           {/* Calendar Preview Mock */}
          <div className="glass-panel p-6">
             <h3 className="font-display font-semibold mb-4">Calendar Preview & Active Members</h3>
             <div className="flex justify-between text-xs font-bold text-muted mb-4 uppercase">
               <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
             </div>
             <div className="flex justify-between text-sm font-medium mb-6">
               {(() => {
                 const today = new Date();
                 const currentDay = today.getDay();
                 const diff = today.getDate() - currentDay + (currentDay === 0 ? -6 : 1);
                 const monday = new Date(today);
                 monday.setDate(diff);

                 return Array.from({length: 7}).map((_, i) => {
                   const d = new Date(monday);
                   d.setDate(d.getDate() + i);
                   const isToday = d.getDate() === today.getDate() && d.getMonth() === today.getMonth();
                   return (
                     <span key={i} className={clsx("w-6 h-6 rounded flex items-center justify-center font-bold", isToday ? "bg-secondary text-[#0a0d14] shadow-neon-secondary" : "text-muted")}>
                       {d.getDate()}
                     </span>
                   );
                 });
               })()}
             </div>
             <div className="mt-4 border-t border-white border-opacity-10 pt-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[10px] text-muted uppercase tracking-widest font-bold">Active Members Filter</p>
                  {filterMemberName && (
                    <button onClick={() => setFilterMemberName(null)} className="text-[9px] text-danger hover:text-white uppercase tracking-wider font-bold">Clear Filter</button>
                  )}
                </div>
                <div className="flex flex-col gap-3">
                  {groupMembers.map((m: any, idx) => {
                    const isMe = m._id === user?._id || m === user?._id;
                    const memberName = m.name || (isMe ? user?.name : 'User');
                    const isActive = filterMemberName === memberName;
                    return (
                      <div 
                        key={idx} 
                        onClick={() => setFilterMemberName(isActive ? null : memberName)}
                        className={clsx("flex items-center gap-3 p-2 rounded-xl border border-white border-dashed transition-all cursor-pointer", isActive ? "bg-white bg-opacity-10 border-opacity-30" : "bg-white bg-opacity-5 border-opacity-10 hover:bg-opacity-10")}
                      >
                         <div className={clsx("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-glass", isMe ? "bg-secondary text-black" : "bg-gradient-to-tr from-primary to-accent text-white")}>
                            {memberName.substring(0, 2).toUpperCase()}
                         </div>
                         <div className="flex-1 flex justify-between items-center">
                            <span className="text-sm font-medium">{memberName} {isMe && '(You)'}</span>
                            <span className="flex w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)]"></span>
                         </div>
                      </div>
                    );
                  })}
                  {groupMembers.length === 0 && user && (
                     <div 
                        onClick={() => setFilterMemberName(filterMemberName === user.name ? null : user.name)}
                        className={clsx("flex items-center gap-3 p-2 rounded-xl border border-white border-dashed transition-all cursor-pointer", filterMemberName === user.name ? "bg-white bg-opacity-10 border-opacity-30" : "bg-white bg-opacity-5 border-opacity-10 hover:bg-opacity-10")}
                      >
                         <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-glass bg-secondary text-black">
                            {user.name.substring(0, 2).toUpperCase()}
                         </div>
                         <div className="flex-1 flex justify-between items-center">
                            <span className="text-sm font-medium">{user.name} (You)</span>
                            <span className="flex w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)]"></span>
                         </div>
                      </div>
                  )}
                </div>
             </div>
          </div>
        </div>

        {/* Middle/Right Column Wrapper */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Topic Distribution */}
          <div className="glass-panel p-6 pb-2 min-h-[400px]">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="flex items-center gap-2 font-display font-bold text-xl mb-1">
                    Topic Distribution <span className="bg-surface text-secondary border border-secondary border-opacity-30 text-[9px] uppercase px-1.5 py-0.5 rounded ml-2">Locked</span>
                  </h3>
                  <p className="text-muted text-sm">Tap a topic to reveal active members and assign it.</p>
                </div>
             </div>

             <div className="flex flex-col gap-4 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
               {topics.length === 0 && (
                 <div className="text-center py-10 opacity-50 flex flex-col items-center">
                   <UserIcon size={48} className="mb-4 text-muted" />
                   <p>No topics loaded. Upload a syllabus and generate your plan.</p>
                 </div>
               )}
               <AnimatePresence>
                 {topics.filter(t => filterMemberName ? t.assignee === filterMemberName : true).map((topic, i) => (
                   <motion.div 
                     key={topic.id}
                     initial={{ opacity: 0, x: -20 }}
                     animate={{ opacity: 1, x: 0 }}
                     transition={{ delay: i * 0.1 }}
                     onClick={() => setSelectedTopicId(selectedTopicId === topic.id ? null : topic.id)}
                     className={clsx("bg-surface bg-opacity-60 border border-white border-opacity-10 p-5 rounded-2xl flex flex-col gap-4 hover:border-opacity-30 transition-all cursor-pointer", selectedTopicId === topic.id && "border-opacity-40")}
                   >
                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                       <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <h4 className="font-semibold text-white tracking-tight text-lg">{topic.title}</h4>
                            <span className={clsx("text-[9px] font-bold uppercase px-2 py-0.5 rounded border border-opacity-20", getPriorityColor(topic.priority), "bg-opacity-10")}>
                              {topic.priority} Priority
                            </span>
                          </div>
                          <p className="text-sm text-gray-400 max-w-lg">{topic.desc}</p>
                       </div>
                       
                       <div className="flex items-center gap-6">
                         <div className="flex items-center gap-2 bg-[#0a0d14] px-3 py-1.5 rounded-lg border border-white border-opacity-5">
                            <div className={clsx("w-6 h-6 rounded-full flex items-center justify-center border",
                              topic.assignee === 'Unassigned' ? 'bg-surface border-dashed border-muted text-muted' : 'bg-gradient-to-tr from-green-400 to-emerald-600 border-none'
                            )}>
                              <UserIcon size={12} className={topic.assignee === 'Unassigned' ? '' : 'text-white'} />
                            </div>
                            <span className={clsx("text-sm font-semibold", topic.assignee === 'Unassigned' ? "text-muted italic" : "text-white")}>{topic.assignee}</span>
                         </div>
                         
                         <div className="flex gap-2 items-center text-[10px] font-bold uppercase tracking-widest text-secondary">
                            <div className={clsx("w-1.5 h-1.5 rounded-full shadow-neon-secondary", topic.status === 'PENDING' ? 'bg-gray-500 shadow-none' : topic.status === 'ASSIGNED' || topic.status === 'ALLOTED' ? 'bg-accent shadow-neon-accent' : 'bg-secondary')}></div>
                            {topic.status}
                         </div>
                       </div>
                     </div>

                     {/* Inline Assignment UI */}
                     {selectedTopicId === topic.id && (
                       <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="border-t border-white border-opacity-10 pt-4 mt-2">
                         {groupAdmins.includes(user?._id as string) && (
                           <>
                             <p className="text-[10px] uppercase font-bold text-muted tracking-widest mb-3">Assign to Member</p>
                             <div className="flex flex-wrap gap-2">
                                {(groupMembers.length > 0 ? groupMembers : [{ _id: user?._id, name: user?.name }]).map((m: any, idx: number) => {
                                   const memberName = m.name || 'User';
                                   return (
                                     <button
                                       key={idx}
                                       onClick={(e) => {
                                          e.stopPropagation();
                                          const newTopics = topics.map(t => t.id === topic.id ? { ...t, assignee: memberName, status: 'ALLOTED' } : t);
                                          setTopics(newTopics);
                                          syncTopicsToServer(newTopics, 'Successfully allotted!');
                                          setSelectedTopicId(null);
                                       }}
                                       className="bg-[#0a0d14] hover:bg-white hover:bg-opacity-5 border border-white border-opacity-10 px-3 py-2 rounded-xl flex items-center gap-2 transition-all"
                                     >
                                       <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-[9px] font-bold text-white shadow-glass">
                                         {memberName.substring(0, 2).toUpperCase()}
                                       </div>
                                       <span className="text-xs font-semibold">{memberName}</span>
                                     </button>
                                   );
                                })}
                                
                                {topic.assignee !== 'Unassigned' && (
                                   <button
                                     onClick={(e) => {
                                        e.stopPropagation();
                                        const newTopics = topics.map(t => t.id === topic.id ? { ...t, assignee: 'Unassigned', status: 'PENDING' } : t);
                                        setTopics(newTopics);
                                        syncTopicsToServer(newTopics, 'Successfully unassigned!');
                                        setSelectedTopicId(null);
                                     }}
                                     className="bg-danger bg-opacity-10 text-danger hover:bg-danger hover:text-white border border-danger border-opacity-30 px-3 py-2 rounded-xl flex items-center gap-2 transition-all font-semibold text-xs ml-auto"
                                   >
                                     <X size={14} /> Unassign
                                   </button>
                                )}
                             </div>
                           </>
                         )}
                          <div className="mt-4 mb-2">
                            <div className="flex items-center justify-between mb-2">
                               <p className="text-[10px] uppercase font-bold text-muted tracking-widest">Collaborative Notes</p>
                               {typingUsers[topic.id] && (
                                 <span className="text-[10px] text-secondary font-bold animate-pulse">
                                   {typingUsers[topic.id]} is typing...
                                 </span>
                               )}
                            </div>
                            <textarea
                              onClick={(e) => e.stopPropagation()}
                              value={topic.notes || ''}
                              onChange={(e) => {
                                 const val = e.target.value;
                                 const newTopics = topics.map(t => t.id === topic.id ? { ...t, notes: val } : t);
                                 setTopics(newTopics);
                                 if (socketRef.current) {
                                    socketRef.current.emit('user_typing', { groupId: activeGroup, topicId: topic.id, userName: user?.name });
                                 }
                                 
                                 if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
                                 saveTimeoutRef.current = setTimeout(() => {
                                    syncTopicsToServer(newTopics);
                                 }, 1000);
                              }}
                              onBlur={() => {
                                 syncTopicsToServer(topics);
                              }}
                              placeholder="Type your notes here... (auto-saves on blur or while typing)"
                              className="w-full bg-[#0a0d14] border border-white border-opacity-10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-primary transition-colors min-h-[100px] resize-none custom-scrollbar"
                            />
                          </div>
                       </motion.div>
                     )}
                   </motion.div>
                 ))}
               </AnimatePresence>
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Squad Synergy Mock */}
            <div className="glass-panel p-6">
              <h3 className="font-display font-semibold mb-1">Squad Synergy</h3>
              <p className="text-xs text-muted mb-6">Real-time task distribution across your squad.</p>
              <div className="flex items-end gap-2 h-24 w-full">
                 {(() => {
                   if (topics.length === 0) return <div className="text-xs text-muted h-full flex items-center">Generate a plan to see member synergy.</div>;
                   
                   const memberStats = groupMembers.map(m => {
                     const memberName = m.name;
                     const assigned = topics.filter(t => t.assignee === memberName);
                     const completed = assigned.filter(t => t.status === 'COMPLETED').length;
                     return { name: memberName, total: assigned.length, completed };
                   });
                   
                   if (memberStats.length === 0 && user) {
                      const assigned = topics.filter(t => t.assignee === user.name);
                      memberStats.push({ name: user.name, total: assigned.length, completed: assigned.filter(t => t.status === 'COMPLETED').length });
                   }

                   const maxAssigned = Math.max(...memberStats.map(s => s.total), 1);
                   
                   return memberStats.map((stat, i) => (
                     <div key={i} className="flex flex-col items-center flex-1 h-full group relative">
                       <div className="w-full bg-white bg-opacity-5 rounded-t-lg h-full flex flex-col justify-end overflow-hidden">
                         <div 
                           className="w-full bg-primary transition-all shadow-[inset_0_0_10px_rgba(255,255,255,0.2)] flex flex-col justify-end rounded-t-sm" 
                           style={{ height: `${(stat.total / maxAssigned) * 100}%` }}
                         >
                            <div className="w-full bg-secondary" style={{ height: `${stat.total > 0 ? (stat.completed / stat.total) * 100 : 0}%` }}></div>
                         </div>
                       </div>
                       <span className="text-[9px] mt-2 font-bold text-muted truncate w-full text-center">{stat.name.substring(0,6)}</span>
                     </div>
                   ));
                 })()}
              </div>
            </div>

            {/* Mastery Projection */}
            <div className="glass-panel p-6 bg-gradient-to-br from-[#1b0b2e] to-surface border border-primary border-opacity-30 relative overflow-hidden group">
              <div className="absolute inset-0 bg-primary opacity-0 group-hover:opacity-10 transition-opacity blur-[50px]"></div>
              <p className="text-[10px] uppercase tracking-widest text-primary font-bold mb-2">Real-Time Progress</p>
              <h3 className="font-display font-bold text-2xl text-white mb-2">Completion Mastery: {computedMastery}%</h3>
              <p className="text-sm text-gray-400 mb-6">Based on your group's current progress, you have completed {completedTopicsCount} out of {totalTopicsCount} assigned topics.</p>
              
              <div className="flex items-center gap-2 text-pink-400 font-bold text-sm">
                <TrendingUp size={16} /> Data synced with Hub
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};

export default Planner;
