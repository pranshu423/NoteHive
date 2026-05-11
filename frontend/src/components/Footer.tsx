import { Globe, Shield } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="w-full bg-[#0a0d14] border-t border-white border-opacity-5 mt-auto pt-16 pb-8">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8">
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-1">
            <h2 className="text-xl font-display font-bold text-white tracking-widest mb-4">
              Note<span className="text-primary">Hive</span>
            </h2>
            <p className="text-muted text-sm max-w-xs leading-relaxed">
              The future of collaborative learning. Built for the modern mind. Redefining digital learning for the elite student.
            </p>
          </div>
          
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-6">Project</h4>
            <ul className="space-y-4">
              <li><a href="#" className="text-sm text-muted hover:text-white transition-colors">About Project</a></li>
              <li><a href="#" className="text-sm text-muted hover:text-white transition-colors">Community Guidelines</a></li>
              <li><a href="#" className="text-sm text-muted hover:text-white transition-colors">Impact Report</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-6">Legal</h4>
            <ul className="space-y-4">
              <li><a href="#" className="text-sm text-muted hover:text-white transition-colors">Privacy Protocol</a></li>
              <li><a href="#" className="text-sm text-muted hover:text-white transition-colors">Newsletter Vault</a></li>
              <li><a href="#" className="text-sm text-muted hover:text-white transition-colors">Terms of Sync</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-6">Stay Synchronized</h4>
            <div className="flex bg-[#121626] rounded-full border border-white border-opacity-10 overflow-hidden w-full max-w-sm focus-within:border-primary transition-colors">
              <input type="email" placeholder="Email address" className="bg-transparent border-none outline-none px-4 py-3 text-sm flex-1 text-white" />
              <button className="bg-primary hover:bg-[#8b5cf6] text-white px-6 font-semibold transition-colors">Join</button>
            </div>
          </div>
        </div>
        
        <div className="pt-8 border-t border-white border-opacity-5 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted">© 2026 NoteHive. The Neon Curator Edition.</p>
          <div className="flex items-center gap-4 text-muted">
            <Globe size={16} className="hover:text-white transition-colors cursor-pointer" />
            <Shield size={16} className="hover:text-white transition-colors cursor-pointer" />
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
