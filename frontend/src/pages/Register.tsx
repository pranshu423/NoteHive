import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { motion } from 'framer-motion';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/register`, { name, email, password });
      login(res.data);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center -mt-16">
      <motion.div 
        initial={{ opacity: 0, y: 30 }} 
        animate={{ opacity: 1, y: 0 }} 
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="max-w-5xl w-full grid grid-cols-1 md:grid-cols-2 gap-0 glass-panel overflow-hidden"
      >
        
        {/* Left Side Branding */}
        <div className="p-12 md:p-16 flex flex-col justify-between bg-gradient-to-br from-[#0d1020] to-surface relative">
          <div className="absolute inset-0 bg-secondary opacity-5 blur-[100px] rounded-full pointer-events-none"></div>
          <div>
            <h2 className="text-xl font-display font-bold text-white tracking-widest mb-16">
              Note<span className="text-primary">Hive</span>
            </h2>
            <h1 className="text-5xl md:text-6xl font-display font-bold leading-tight mb-6">
              Begin your <br />
              <span className="text-gradient">journey</span> <br />
              to mastery.
            </h1>
            <p className="text-muted text-lg max-w-sm">
              Create your account to start curating groups, synchronizing tasks, and accelerating your academic performance.
            </p>
          </div>
        </div>

        {/* Right Side Form */}
        <div className="p-12 md:p-16 bg-[#161a2b] flex flex-col justify-center">
          <div className="max-w-sm mx-auto w-full">
            <h2 className="text-3xl font-display font-semibold mb-2">Create Account</h2>
            <p className="text-muted mb-8">Join the elite learning network</p>

            <form onSubmit={handleSubmit} className="space-y-5">
              {error && <div className="p-3 bg-danger bg-opacity-20 border border-danger border-opacity-50 rounded-lg text-danger text-sm">{error}</div>}
              
              <div>
                <label className="block text-xs font-semibold text-muted uppercase mb-2">Full Name</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-[#0a0d14] border border-white border-opacity-10 rounded-xl px-4 py-3.5 text-sm focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all"
                  placeholder="Your Name"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted uppercase mb-2">Email Address</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full bg-[#0a0d14] border border-white border-opacity-10 rounded-xl px-4 py-3.5 text-sm focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all"
                  placeholder="Your Email Address"
                  required
                />
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-muted uppercase mb-2">Password</label>
                <input 
                  type="password" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full bg-[#0a0d14] border border-white border-opacity-10 rounded-xl px-4 py-3.5 text-sm focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all"
                  placeholder="••••••••"
                  required
                />
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-secondary text-[#0a0d14] hover:bg-opacity-90 font-bold py-4 rounded-xl shadow-neon-secondary transition-all mt-4 disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Initialize Profile'}
              </button>
            </form>
            
            <p className="text-center text-sm text-muted mt-8">
              Already have an account? <span onClick={() => navigate('/login')} className="text-primary cursor-pointer hover:text-white transition-colors">Sign in</span>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
