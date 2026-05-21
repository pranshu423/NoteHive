import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bell, Settings, LogOut, User as UserIcon, X } from 'lucide-react';
import clsx from 'clsx';
import { io } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from './NotificationToast';

const Navbar = () => {
  const { user, logout, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<{id: string, message: string, time: Date}[]>([]);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user && isSettingsOpen) {
      setEditName(user.name);
      setEditEmail(user.email);
    }
  }, [user, isSettingsOpen]);

  useEffect(() => {
    if (user?.token) {
      import('axios').then((axios) => {
        axios.default.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/notifications`, {
          headers: { Authorization: `Bearer ${user.token}` }
        }).then(res => {
          setNotifications(res.data.map((n: any) => ({
            id: n._id, message: n.message, time: new Date(n.createdAt)
          })));
        }).catch(() => console.log('Failed to fetch notifications'));
      });
    }
  }, [user]);

  useEffect(() => {
    if (!user?._id) return;
    const socket = io((import.meta.env.VITE_API_URL || 'http://localhost:5000'));
    socket.on('connect', () => {
      socket.emit('join_user', user._id);
    });
    socket.on('notification', (msg: string) => {
      setNotifications(prev => [{ id: Math.random().toString(), message: msg, time: new Date() }, ...prev].slice(0, 5));
      toast(msg, 'success');
    });
    return () => { socket.disconnect(); };
  }, [user?._id]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const saveSettings = async () => {
    setIsSaving(true);
    try {
      const axios = (await import('axios')).default;
      const res = await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/profile`, 
        { name: editName, email: editEmail },
        { headers: { Authorization: `Bearer ${user?.token}` } }
      );
      login(res.data);
      setIsSettingsOpen(false);
    } catch (err) {
      alert('Failed to update profile');
    }
    setIsSaving(false);
  };

  const navLinks = [
    { name: 'Explore Groups', path: '/explore' },
    { name: 'My Sessions', path: '/sessions' },
    { name: 'AI Insights', path: '/' },
  ];

  return (
    <>
    <nav className="w-full border-b border-white border-opacity-10 bg-surface bg-opacity-80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
        
        <div className="flex items-center gap-12">
          <Link to="/" className="text-xl font-display font-bold text-white tracking-widest">
            Note<span className="text-primary">Hive</span>
          </Link>
          
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={clsx(
                  "text-sm font-medium transition-all duration-300 relative py-5",
                  location.pathname === link.path ? "text-primary" : "text-muted hover:text-white"
                )}
              >
                {link.name}
                {location.pathname === link.path && (
                  <span className="absolute bottom-0 left-0 w-full h-[2px] bg-primary shadow-neon-primary rounded-t-full"></span>
                )}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-6 relative">
          <div className="relative">
            <button onClick={() => setIsNotifOpen(!isNotifOpen)} className="text-muted hover:text-white transition-colors relative">
              <Bell size={20} />
              {notifications.length > 0 && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-danger rounded-full shadow-[0_0_8px_rgba(239,68,68,0.8)]"></span>}
            </button>
            <AnimatePresence>
              {isNotifOpen && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="absolute right-0 mt-4 w-72 bg-surface border border-white border-opacity-10 rounded-xl shadow-glass overflow-hidden z-50">
                  <div className="p-4 border-b border-white border-opacity-10 font-bold text-sm">Notifications</div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-xs text-muted text-center italic">Caught up for now.</div>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} className="p-4 border-b border-white border-opacity-5 hover:bg-white hover:bg-opacity-5 transition-colors">
                          <p className="text-xs text-gray-300">{n.message}</p>
                          <span className="text-[10px] text-muted mt-1 block">{n.time.toLocaleTimeString()}</span>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button onClick={() => setIsSettingsOpen(true)} className="text-muted hover:text-white transition-colors">
            <Settings size={20} />
          </button>
          
          {user ? (
            <div className="relative">
              <div onClick={() => setIsProfileOpen(!isProfileOpen)} className="flex items-center gap-3 bg-white bg-opacity-5 rounded-full py-1.5 px-3 border border-white border-opacity-10 cursor-pointer hover:bg-opacity-10 transition-all shadow-glass select-none">
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-xs font-bold shadow-neon-primary">
                  {user.name.substring(0, 2).toUpperCase()}
                </div>
                <span className="text-sm font-medium pr-1 text-gray-200">{user.name.split(' ')[0]}</span>
              </div>
              <AnimatePresence>
                {isProfileOpen && (
                  <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="absolute right-0 mt-3 w-48 bg-surface border border-white border-opacity-10 rounded-xl shadow-glass overflow-hidden z-50 flex flex-col p-1">
                    <div className="px-4 py-3 border-b border-white border-opacity-10 mb-1">
                      <p className="text-sm font-bold truncate">{user.name}</p>
                      <p className="text-xs text-muted truncate">{user.email}</p>
                    </div>
                    <button onClick={() => { setIsSettingsOpen(true); setIsProfileOpen(false); }} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:bg-white hover:bg-opacity-5 hover:text-white rounded-lg transition-colors text-left">
                      <UserIcon size={14} /> Profile Settings
                    </button>
                    <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 text-sm text-danger hover:bg-danger hover:bg-opacity-10 rounded-lg transition-colors text-left mt-1">
                      <LogOut size={14} /> Log Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link to="/login" className="bg-primary hover:bg-opacity-80 text-white text-sm font-medium py-2 px-5 rounded-full shadow-neon-primary transition-all">
              Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-70 p-4">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="glass-panel p-8 w-full max-w-md relative bg-[#0d1020]">
              <button onClick={() => setIsSettingsOpen(false)} className="absolute top-4 right-4 text-muted hover:text-white transition-colors">
                <X size={20} />
              </button>
              <h2 className="text-2xl font-display font-bold mb-6 flex items-center gap-2"><Settings className="text-primary"/> Global Settings</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Display Name</label>
                  <input type="text" value={editName} onChange={e => setEditName(e.target.value)} className="w-full bg-white bg-opacity-5 border border-white border-opacity-10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Email Address</label>
                  <input type="email" value={editEmail} onChange={e => setEditEmail(e.target.value)} className="w-full bg-white bg-opacity-5 border border-white border-opacity-10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors" />
                </div>
                <div className="pt-4 border-t border-white border-opacity-10 flex justify-end gap-3 mt-6">
                  <button onClick={() => setIsSettingsOpen(false)} className="bg-white bg-opacity-5 hover:bg-opacity-10 py-2.5 px-6 rounded-xl text-sm font-medium transition-colors">Cancel</button>
                  <button onClick={saveSettings} disabled={isSaving} className="bg-primary hover:bg-[#8b5cf6] text-white py-2.5 px-6 rounded-xl text-sm font-medium shadow-neon-primary transition-colors disabled:opacity-50">
                    {isSaving ? 'Saving...' : 'Update Profile'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
