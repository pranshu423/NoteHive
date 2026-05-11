import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const Login = () => {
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
      const res = await axios.post('http://localhost:5000/api/auth/login', { email, password });
      login(res.data);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center -mt-16">
      <div className="max-w-5xl w-full grid grid-cols-1 md:grid-cols-2 gap-0 glass-panel overflow-hidden">
        
        {/* Left Side Branding */}
        <div className="p-12 md:p-16 flex flex-col justify-between bg-gradient-to-br from-surface to-[#0d1020] relative">
          <div className="absolute inset-0 bg-primary opacity-5 blur-[100px] rounded-full pointer-events-none"></div>
          <div>
            <h2 className="text-xl font-display font-bold text-white tracking-widest mb-16">
              Note<span className="text-primary">Hive</span>
            </h2>
            <h1 className="text-5xl md:text-6xl font-display font-bold leading-tight mb-6">
              Unlock your <br />
              <span className="text-gradient">potential</span> <br />
              together.
            </h1>
            <p className="text-muted text-lg max-w-sm">
              Join the next generation of collaborative learners. Curate your focus, sync your notes, and scale your intelligence.
            </p>
          </div>
          
          <div className="mt-16 flex items-center gap-4">
            <div className="flex -space-x-3">
              <div className="w-10 h-10 rounded-full bg-blue-500 border-2 border-surface"></div>
              <div className="w-10 h-10 rounded-full bg-purple-500 border-2 border-surface"></div>
              <div className="w-10 h-10 rounded-full bg-pink-500 border-2 border-surface"></div>
            </div>
            <p className="text-sm text-gray-400 font-medium">Join 2,400+ active study groups today</p>
          </div>
        </div>

        {/* Right Side Form */}
        <div className="p-12 md:p-16 bg-[#161a2b] flex flex-col justify-center">
          <div className="max-w-sm mx-auto w-full">
            <h2 className="text-3xl font-display font-semibold mb-2">Welcome Back</h2>
            <p className="text-muted mb-8">Your study group is waiting</p>
            
            <div className="flex gap-4 mb-8">
              <button className="flex-1 bg-white bg-opacity-5 hover:bg-opacity-10 border border-white border-opacity-10 py-3 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2">
                <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-4 h-4" /> Google
              </button>
              <button className="flex-1 bg-white bg-opacity-5 hover:bg-opacity-10 border border-white border-opacity-10 py-3 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2">
                <img src="https://www.svgrepo.com/show/353655/discord-icon.svg" alt="Discord" className="w-4 h-4" /> Discord
              </button>
            </div>
            
            <div className="relative flex items-center justify-center mb-8">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white border-opacity-10"></div></div>
              <span className="relative bg-[#161a2b] px-4 text-xs text-muted uppercase font-semibold">Or via email</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {error && <div className="p-3 bg-danger bg-opacity-20 border border-danger border-opacity-50 rounded-lg text-danger text-sm">{error}</div>}
              
              <div>
                <label className="block text-xs font-semibold text-muted uppercase mb-2">Email Address</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full bg-[#0a0d14] border border-white border-opacity-10 rounded-xl px-4 py-3.5 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  placeholder="name@university.edu"
                  required
                />
              </div>
              
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-muted uppercase">Password</label>
                  <a href="#" className="text-xs text-primary hover:text-white transition-colors">Forgot?</a>
                </div>
                <input 
                  type="password" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full bg-[#0a0d14] border border-white border-opacity-10 rounded-xl px-4 py-3.5 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  placeholder="••••••••"
                  required
                />
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-primary hover:bg-[#8b5cf6] text-white font-semibold py-4 rounded-xl shadow-neon-primary transition-all mt-4 disabled:opacity-50"
              >
                {loading ? 'Authenticating...' : 'Get Started'}
              </button>
            </form>
            
            <p className="text-center text-sm text-muted mt-8">
              Don't have an account? <span onClick={() => navigate('/register')} className="text-secondary cursor-pointer hover:text-white transition-colors">Sign up for free</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
