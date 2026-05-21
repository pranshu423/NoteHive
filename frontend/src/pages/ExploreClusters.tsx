import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Plus, Users, Activity, X, Trash2 } from 'lucide-react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { io } from 'socket.io-client';
import { toast } from '../components/NotificationToast';

interface Group {
  _id: string;
  name: string;
  description: string;
  tags: string[];
  members: any[];
  admins?: string[];
  meetLink?: string;
  createdBy?: any;
}

const ExploreClusters = () => {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [filterMode, setFilterMode] = useState<'all' | 'my'>('all');
  const [sortMode, setSortMode] = useState<'recommended' | 'rising' | 'newest'>('recommended');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [deleteConfirmGroup, setDeleteConfirmGroup] = useState<Group | null>(null);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');


  useEffect(() => {
    const socket = io((import.meta.env.VITE_API_URL || 'http://localhost:5000'));
    socket.on('group_created', (newGroup: Group) => {
       setGroups(prev => [newGroup, ...prev.filter(g => g._id !== newGroup._id)]);
    });
    socket.on('group_updated', (updatedGroup: Group) => {
       setGroups(prev => prev.map(g => g._id === updatedGroup._id ? updatedGroup : g));
    });
    socket.on('group_deleted', (deletedId: string) => {
       setGroups(prev => prev.filter(g => g._id !== deletedId));
    });
    return () => { socket.disconnect(); };
  }, []);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/groups`, {
          headers: { Authorization: `Bearer ${user?.token}` }
        });
        setGroups(res.data);
      } catch (err) {
        console.error('Failed to fetch groups', err);
      }
    };
    if (user?.token) fetchGroups();
  }, [user]);

  const joinGroup = async (group: Group) => {
    try {
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/groups/${group._id}/join`, {}, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      // The socket emission will update the UI automatically.
      if (group.meetLink) {
        window.open(group.meetLink, '_blank');
      } else {
        window.open('https://meet.google.com/new', '_blank');
      }
    } catch (err) {
      toast('Error joining group', 'error');
    }
  };

  const deleteHub = async (group: Group) => {
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/groups/${group._id}`, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      if (selectedGroup?._id === group._id) setSelectedGroup(null);
    } catch (err: any) {
      toast(err?.response?.data?.message || 'Error deleting hub', 'error');
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!newGroupName.trim() || !newGroupDesc.trim()) return;
    try {
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/groups`, {
        name: newGroupName, description: newGroupDesc, tags: []
      }, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      setIsModalOpen(false);
      setNewGroupName('');
      setNewGroupDesc('');
    } catch(err) {
      toast('Error creating group', 'error');
    }
  };

  const activeHubsCount = groups.filter(g => g.members.some(m => m._id === user?._id || m === user?._id)).length;
  
  let displayedGroups = filterMode === 'my' ? groups.filter(g => g.members.some(m => m._id === user?._id || m === user?._id)) : [...groups];
  
  if (sortMode === 'rising') {
    displayedGroups.sort((a,b) => b.members.length - a.members.length);
  } else if (sortMode === 'newest') {
    displayedGroups.sort((a,b) => (b._id > a._id ? 1 : -1));
  } else {
    displayedGroups.sort((a,b) => a.name.localeCompare(b.name));
  }
  
  const featuredHub = groups.length > 0 ? [...groups].sort((a,b) => b.members.length - a.members.length)[0] : null;

  const allTags = groups.flatMap(g => g.tags && g.tags.length > 0 ? g.tags : g.name.split(' ').filter(w => w.length > 4).map(w => `#${w}`));
  const tagCounts = allTags.reduce((acc, tag) => { acc[tag] = (acc[tag] || 0) + 1; return acc; }, {} as Record<string, number>);
  const trendingTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(e => e[0]);
  
  const totalMembers = new Set(groups.flatMap(g => g.members.map(m => m._id))).size;

  return (
    <>
      <div className="flex gap-8 mt-6">
      
      {/* Sidebar: Hub Central */}
      <div className="w-72 hidden lg:flex flex-col gap-8 shrink-0">
        <div className="glass-panel p-6">
          <h3 className="font-display font-semibold text-lg mb-2">Hub Central</h3>
          <p className="text-muted text-sm mb-6">Your portal to collaborative high-performance studying.</p>
          
          <button onClick={() => setIsModalOpen(true)} className="w-full bg-primary hover:bg-[#8b5cf6] text-white py-3 rounded-xl font-medium shadow-neon-primary mb-4 transition-all flex items-center justify-center gap-2">
            Create New Group <Plus size={18} />
          </button>
          
          <button onClick={() => setFilterMode(prev => prev === 'all' ? 'my' : 'all')} className={`w-full ${filterMode === 'my' ? 'bg-white bg-opacity-20 border-primary' : 'bg-white bg-opacity-5 hover:bg-opacity-10 border-white border-opacity-10'} border py-3 rounded-xl font-medium transition-all flex items-center justify-between px-4`}>
            <span>My Active Hubs</span>
            <span className="bg-primary bg-opacity-20 text-primary text-xs font-bold py-1 px-2 rounded">{activeHubsCount}</span>
          </button>
        </div>

        <div>
          <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-4 px-2">Trending Topics</h4>
          <div className="flex flex-col gap-2">
            {(trendingTags.length > 0 ? trendingTags : ['#StudySync', '#Collaboration']).map((tag, idx) => (
              <button key={idx} className="text-left px-4 py-2 border border-white border-opacity-10 rounded-lg hover:border-primary hover:text-primary transition-all text-sm w-fit text-gray-300 truncate max-w-full">
                {tag}
              </button>
            ))}
          </div>
        </div>

        <div className="relative rounded-2xl overflow-hidden mt-6 shadow-neon-secondary h-48 border border-white border-opacity-10 bg-center bg-cover" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=400')" }}>
          <div className="absolute inset-0 bg-black bg-opacity-60"></div>
          <div className="absolute inset-0 p-4 flex flex-col justify-end">
             <span className="bg-secondary text-[#0a0d14] text-[10px] font-bold px-2 py-0.5 rounded shadow-neon-secondary w-fit mb-2 uppercase">Network Pulse</span>
             <h4 className="font-display font-bold text-lg leading-tight">Join {totalMembers || 1} active learners across {groups.length} live hubs.</h4>
          </div>
        </div>
      </div>

      {/* Main Content: Explore Grid */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-display font-bold text-white mb-2 tracking-tight">Explore Clusters</h1>
            <p className="text-muted text-lg">{groups.length} active study groups formed in your network.</p>
          </div>
          
          <div className="flex bg-white bg-opacity-5 rounded-full p-1 border border-white border-opacity-10 w-fit">
            <button onClick={() => setSortMode('recommended')} className={`${sortMode === 'recommended' ? 'bg-primary shadow-neon-primary text-white' : 'text-muted hover:text-white'} text-sm font-medium py-1.5 px-6 rounded-full transition-all`}>Recommended</button>
            <button onClick={() => setSortMode('rising')} className={`${sortMode === 'rising' ? 'bg-primary shadow-neon-primary text-white' : 'text-muted hover:text-white'} text-sm font-medium py-1.5 px-6 rounded-full transition-all`}>Rising</button>
            <button onClick={() => setSortMode('newest')} className={`${sortMode === 'newest' ? 'bg-primary shadow-neon-primary text-white' : 'text-muted hover:text-white'} text-sm font-medium py-1.5 px-6 rounded-full transition-all`}>Newest</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Featured Large Card */}
          {featuredHub && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="md:col-span-2 glass-panel p-0 overflow-hidden flex flex-col md:flex-row shadow-glass mb-2 group">
               <div className="w-full md:w-5/12 h-48 md:h-auto relative bg-[#0d1020] flex items-center justify-center p-6 border-r border-white border-opacity-5">
                 <div className="text-[10px] font-mono text-green-400 absolute inset-0 p-4 opacity-30 select-none overflow-hidden" dangerouslySetInnerHTML={{ __html: `function backprop(error) {<br>  let delta = error * sigmoidDeriv();<br>  return gradients.map(g => g * delta);<br>}<br>train(epochs=1000);` }}></div>
                 <span className="bg-primary text-white text-[10px] uppercase font-bold px-3 py-1 rounded-full absolute top-4 left-4 shadow-neon-primary z-10 tracking-wider">Top Hub</span>
               </div>
               <div className="p-8 flex-1 flex flex-col justify-center bg-gradient-to-br from-surface to-[#0a0d14]">
                  <div className="flex gap-2 mb-3">
                    {featuredHub.tags && featuredHub.tags.length > 0 ? featuredHub.tags.slice(0, 2).map((t, idx) => (
                      <span key={idx} className="text-xs text-secondary bg-secondary bg-opacity-10 px-2 py-0.5 rounded border border-secondary border-opacity-20 font-medium">{t}</span>
                    )) : (
                      <span className="text-xs text-secondary bg-secondary bg-opacity-10 px-2 py-0.5 rounded border border-secondary border-opacity-20 font-medium">Trending</span>
                    )}
                  </div>
                  <h2 className="text-2xl font-display font-bold mb-3 group-hover:text-secondary transition-colors">{featuredHub.name}</h2>
                  <p className="text-muted text-sm mb-6 max-w-lg">{featuredHub.description}</p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center text-sm font-semibold text-muted gap-2">
                        <Users size={16} /> {featuredHub.members.length} Active Members
                      </div>
                    </div>
                    <button onClick={() => joinGroup(featuredHub)} className="bg-white text-[#0a0d14] hover:bg-gray-200 font-bold py-2.5 px-6 rounded-full transition-all">Join Session</button>
                  </div>
               </div>
            </motion.div>
          )}

          {/* Dynamic Render of Created Groups */}
          {displayedGroups.map((group, index) => {
            const isAdmin = group.createdBy?._id === user?._id || group.createdBy === user?._id || group.admins?.includes(user?._id as any);
            return (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.1 }} key={group._id} className="glass-panel p-6 flex flex-col justify-between group hover:border-primary hover:border-opacity-30 transition-colors relative">
              {isAdmin && (
                <button onClick={() => setDeleteConfirmGroup(group)} className="absolute top-4 right-4 text-muted hover:text-danger transition-colors bg-white bg-opacity-5 hover:bg-opacity-10 p-2 rounded-full shadow-glass z-10">
                  <Trash2 size={14} />
                </button>
              )}
              <div>
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-accent mb-4 flex items-center justify-center">
                  <Activity size={18} className="text-white" />
                </div>
                <h3 className="text-xl font-display font-bold mb-2 group-hover:text-primary transition-colors">{group.name}</h3>
                <p className="text-sm text-gray-400 mb-6 line-clamp-2">{group.description}</p>
              </div>
              
              <div className="mt-auto">
                <div className="flex items-center gap-4 text-xs font-semibold text-muted mb-6">
                  <span className="flex items-center gap-1"><Users size={14}/> {group.members.length} Members</span>
                  {group.members.length > 3 && <span className="flex items-center gap-1 text-accent"><Activity size={14}/> HOT</span>}
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setSelectedGroup(group)} className="flex-1 border border-white border-opacity-10 hover:bg-white hover:bg-opacity-5 py-2.5 rounded-xl text-sm font-medium transition-colors">Details</button>
                  <button onClick={() => joinGroup(group)} className="flex-1 bg-white bg-opacity-10 hover:bg-primary hover:text-white py-2.5 rounded-xl text-sm font-medium transition-all shadow-[inset_0_0_10px_rgba(255,255,255,0.05)] text-gray-300">Express Join</button>
                </div>
              </div>
            </motion.div>
            );
          })}
          
        </div>
      </div>

      {/* Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 p-4">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass-panel p-8 w-full max-w-md relative bg-[#0d1020]">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-muted hover:text-white transition-colors">
              <X size={20} />
            </button>
            <h2 className="text-2xl font-display font-bold mb-6">Create New Hub</h2>
            <form onSubmit={handleCreateGroup} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Hub Name</label>
                <input 
                  type="text" 
                  value={newGroupName} 
                  onChange={(e) => setNewGroupName(e.target.value)} 
                  className="w-full bg-white bg-opacity-5 border border-white border-opacity-10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors" 
                  placeholder="e.g. Adv. Physics Seminar"
                  required 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Description</label>
                <textarea 
                  value={newGroupDesc} 
                  onChange={(e) => setNewGroupDesc(e.target.value)} 
                  className="w-full bg-white bg-opacity-5 border border-white border-opacity-10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors resize-none" 
                  placeholder="What is this hub about?"
                  rows={3}
                  required 
                />
              </div>
              <button type="submit" className="w-full bg-primary hover:bg-[#8b5cf6] text-white py-3 rounded-xl font-medium shadow-neon-primary mt-2 transition-all">
                Launch Hub
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Details Modal */}
      {selectedGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 p-4">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass-panel p-8 w-full max-w-md relative bg-[#0d1020] max-h-[80vh] overflow-y-auto custom-scrollbar">
            <button onClick={() => setSelectedGroup(null)} className="absolute top-4 right-4 text-muted hover:text-white transition-colors">
              <X size={20} />
            </button>
            <div className="mb-6 border-b border-white border-opacity-10 pb-4">
              <h2 className="text-2xl font-display font-bold mb-2">{selectedGroup.name}</h2>
              <p className="text-muted text-sm">{selectedGroup.description}</p>
            </div>
            
            <div className="mb-6">
               <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-3">Members ({selectedGroup.members.length})</h4>
               <div className="flex flex-col gap-3">
                 {selectedGroup.members.map((m: any, idx: number) => (
                   <div key={idx} className="flex items-center gap-3">
                     <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-xs font-bold text-white uppercase">
                       {m?.name ? m.name.substring(0, 2) : 'AN'}
                     </div>
                     <span className="text-sm font-medium">{m?.name || 'Anonymous User'}</span>
                   </div>
                 ))}
               </div>
            </div>

            <button onClick={() => { setSelectedGroup(null); joinGroup(selectedGroup); }} className="w-full bg-primary hover:bg-[#8b5cf6] text-white py-3 rounded-xl font-medium shadow-neon-primary transition-all">
              Join Session Now
            </button>
            
            {(() => {
               const isAdmin = selectedGroup.createdBy?._id === user?._id || selectedGroup.createdBy === user?._id || selectedGroup.admins?.includes(user?._id as any);
               return isAdmin && (
                 <button onClick={() => { setDeleteConfirmGroup(selectedGroup); setSelectedGroup(null); }} className="w-full mt-3 bg-transparent border border-danger border-opacity-50 text-danger hover:bg-danger hover:text-white py-3 rounded-xl font-medium transition-all text-sm">
                   Delete Hub Permanently
                 </button>
               );
            })()}
          </motion.div>
        </div>
      )}

    </div>
      
      {/* Custom Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirmGroup && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-70 p-4">
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="glass-panel p-8 w-full max-w-sm relative bg-[#0d1020] border border-danger border-opacity-30 text-center shadow-glass">
              <div className="w-16 h-16 bg-danger bg-opacity-10 rounded-full flex items-center justify-center mx-auto mb-4 text-danger border border-danger border-opacity-20 shadow-[0_0_15px_rgba(239,68,68,0.2)]">
                <Trash2 size={32} />
              </div>
              <h2 className="text-2xl font-display font-bold mb-2">Delete Hub?</h2>
              <p className="text-muted text-sm mb-6">Are you sure you want to permanently delete <span className="text-white font-bold">{deleteConfirmGroup.name}</span>? All study plans and active sessions will be destroyed.</p>
              
              <div className="flex gap-3">
                <button onClick={() => setDeleteConfirmGroup(null)} className="flex-1 bg-white bg-opacity-5 hover:bg-opacity-10 py-3 rounded-xl text-sm font-medium transition-colors border border-white border-opacity-10">
                  Cancel
                </button>
                <button onClick={() => { deleteHub(deleteConfirmGroup); setDeleteConfirmGroup(null); }} className="flex-1 bg-danger hover:bg-opacity-80 text-white py-3 rounded-xl text-sm font-medium shadow-[0_0_15px_rgba(239,68,68,0.4)] transition-all">
                  Yes, Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ExploreClusters;
