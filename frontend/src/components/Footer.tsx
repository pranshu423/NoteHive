import { Globe, Shield, Zap, Layers, Network, Activity } from 'lucide-react';
import { motion } from 'framer-motion';

const scrollingText = [
  "Collaborative Planning", "AI-Driven Insights", "Real-Time Sync", 
  "Elite Focus", "Squad Synergy", "Neural Architecture", 
  "Mastery Projections", "Dynamic Analytics"
];

const Footer = () => {
  return (
    <footer className="w-full bg-[#0a0d14] border-t border-white border-opacity-5 mt-auto pt-16 pb-8 overflow-hidden relative">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 relative z-10">
        
        {/* Animated Marquee */}
        <div className="mb-16 flex overflow-hidden whitespace-nowrap">
          <motion.div 
            animate={{ x: [0, -1500] }}
            transition={{ repeat: Infinity, ease: "linear", duration: 30 }}
            className="flex items-center gap-12"
          >
            {[...scrollingText, ...scrollingText, ...scrollingText].map((text, idx) => (
              <div key={idx} className="flex items-center gap-4">
                <Zap size={16} className="text-primary" />
                <span className="text-2xl font-display font-bold text-white opacity-80 uppercase tracking-widest">{text}</span>
              </div>
            ))}
          </motion.div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-12">
          <div>
            <h2 className="text-3xl font-display font-bold text-white tracking-widest mb-2">
              Note<span className="text-primary">Hive</span>
            </h2>
            <p className="text-muted text-sm max-w-sm leading-relaxed">
              The future of collaborative learning. Built for the modern mind. Redefining digital learning for the elite student.
            </p>
          </div>
          
          <div className="flex gap-4">
            <motion.div whileHover={{ scale: 1.1, rotate: 5 }} className="w-12 h-12 rounded-full border border-white border-opacity-10 flex items-center justify-center bg-white bg-opacity-5 hover:bg-primary transition-colors cursor-pointer text-muted hover:text-white shadow-neon-primary">
              <Network size={20} />
            </motion.div>
            <motion.div whileHover={{ scale: 1.1, rotate: -5 }} className="w-12 h-12 rounded-full border border-white border-opacity-10 flex items-center justify-center bg-white bg-opacity-5 hover:bg-secondary transition-colors cursor-pointer text-muted hover:text-[#0a0d14] shadow-neon-secondary">
              <Layers size={20} />
            </motion.div>
            <motion.div whileHover={{ scale: 1.1, rotate: 5 }} className="w-12 h-12 rounded-full border border-white border-opacity-10 flex items-center justify-center bg-white bg-opacity-5 hover:bg-accent transition-colors cursor-pointer text-muted hover:text-[#0a0d14] shadow-neon-accent">
              <Activity size={20} />
            </motion.div>
          </div>
        </div>
        
        <div className="pt-8 border-t border-white border-opacity-5 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted">© 2026 NoteHive.</p>
          <div className="flex items-center gap-4 text-muted">
            <Globe size={16} className="hover:text-white transition-colors cursor-pointer" />
            <Shield size={16} className="hover:text-white transition-colors cursor-pointer" />
          </div>
        </div>

      </div>
      
      {/* Background glow for footer */}
      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[800px] h-[200px] bg-primary opacity-5 blur-[100px] pointer-events-none"></div>
    </footer>
  );
};

export default Footer;
