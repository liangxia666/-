import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import { Button } from '../components/ui/button';
import { motion } from 'motion/react';
import logoImg from '../assets/images/ai_mic_logo_1784945685862.jpg';
import { 
  ArrowRight, 
  Terminal, 
  Cpu, 
  Zap, 
  Shield, 
  ChevronRight, 
  Play, 
  Search,
  CheckCircle2,
  Sparkles,
  MessageSquare,
  BarChart3 
} from 'lucide-react';

export default function Landing() {
  const navigate = useNavigate();
  const token = useAuthStore((state) => state.token);
  const [typedText, setTypedText] = useState('');
  const fullText = '正在加载Java后端面试题库...';

  useEffect(() => {
    if (token) {
      navigate('/home', { replace: true });
    }
  }, [token, navigate]);

  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      setTypedText(fullText.substring(0, i));
      i++;
      if (i > fullText.length) {
        clearInterval(timer);
      }
    }, 100);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#020617] text-white relative overflow-hidden font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      <ParticleBackground />

      {/* Top Navigation */}
      <nav className="relative z-20 flex items-center justify-between px-6 py-6 md:px-12">
        <div className="flex items-center gap-2 group cursor-pointer" onClick={() => navigate('/')}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.5)] group-hover:scale-110 transition-transform duration-300 overflow-hidden">
            <img src={logoImg} alt="智面Rush Logo" className="w-full h-full object-cover" />
          </div>
          <div className="text-2xl font-bold font-heading tracking-tighter text-white">
            智面<span className="text-cyan-400">Rush</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            className="text-slate-400 hover:text-cyan-400 font-medium hidden sm:flex hover:bg-white/5"
            onClick={() => navigate('/login')}
          >
            登录
          </Button>
          <Button 
            className="rounded-xl px-6 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)] transition-all duration-300"
            onClick={() => navigate('/login')}
          >
            立即开始
          </Button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-100px)] px-4 text-center max-w-5xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-10 px-6 py-1.5 bg-cyan-500/10 backdrop-blur-md border border-cyan-500/30 rounded-full font-mono text-[10px] md:text-xs uppercase tracking-[0.3em] text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.1)]"
        >
          SYSTEM STATUS: ACTIVE // V3.0.1
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="text-6xl md:text-8xl lg:text-9xl font-bold font-heading mb-10 leading-[1] tracking-tighter"
        >
          <span className="block text-white drop-shadow-[0_0_30px_rgba(255,255,255,0.2)]">
            让 AI 助你斩获
          </span>
          <span className="block text-transparent bg-clip-text bg-gradient-to-b from-cyan-300 to-cyan-600 drop-shadow-[0_0_40px_rgba(6,182,212,0.4)]">
            心仪大厂 Offer
          </span>
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.6 }}
          className="max-w-3xl text-slate-400 mb-14 leading-relaxed font-medium text-lg md:text-xl"
        >
          <span className="text-cyan-400 font-bold">智面Rush:</span> 大学生专属 AI 求职管家。
          <br className="hidden md:block" />
          自动筛选、智能简历重构、自动化投递，你的第一个 Offer，由 AI 护航。
        </motion.p>

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="w-full max-w-3xl mb-20 relative group"
        >
          <div className="absolute -top-3 left-8 px-3 bg-[#020617] text-[10px] font-mono text-cyan-500/60 z-10 tracking-widest border-x border-cyan-500/30">INPUT_PROMPT::TERMINAL</div>
          <div className="relative flex items-center w-full px-8 py-8 bg-slate-950/40 backdrop-blur-xl border border-cyan-500/20 rounded-2xl shadow-[0_0_50px_rgba(6,182,212,0.05)] overflow-hidden group-hover:border-cyan-500/40 transition-colors duration-500">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 to-transparent pointer-events-none" />
            <div className="flex items-center gap-4 w-full">
              <Search className="h-6 w-6 text-cyan-400 shrink-0" />
              <span className="font-mono text-slate-300 text-sm md:text-xl text-left flex-1 tracking-tight">
                {typedText}
                <span className="inline-block w-2.5 h-6 ml-1 bg-cyan-400 animate-pulse align-middle" />
              </span>
              <div className="hidden md:block text-[10px] font-mono text-slate-600 uppercase tracking-tighter">
                SHIFT + ENTER TO EXECUTE
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1 }}
        >
          <Button 
            size="lg"
            className="h-16 px-12 text-xl font-bold rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_30px_rgba(6,182,212,0.4)] hover:shadow-[0_0_50px_rgba(6,182,212,0.6)] hover:scale-105 transition-all duration-300 border-none"
            onClick={() => navigate('/login')}
          >
            开启你的面试之旅
          </Button>
        </motion.div>
      </main>

      {/* Bottom Decorative Line */}
      <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />
    </div>
  );
}

function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const particles: { 
      x: number; 
      y: number; 
      vx: number; 
      vy: number; 
      size: number; 
      color: string;
      originalX: number;
      originalY: number;
    }[] = [];
    
    const numParticles = Math.floor((width * height) / 10000); 

    for (let i = 0; i < numParticles; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      particles.push({
        x,
        y,
        originalX: x,
        originalY: y,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: Math.random() * 2 + 0.5,
        color: Math.random() > 0.5 ? '#06b6d4' : '#22d3ee', // Cyan-500 and Cyan-400
      });
    }

    let mouseX = -1000;
    let mouseY = -1000;

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    const handleMouseLeave = () => {
      mouseX = -1000;
      mouseY = -1000;
    };

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('resize', handleResize);

    let animationFrameId: number;

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        // Natural movement
        p.x += p.vx;
        p.y += p.vy;

        // Wrap around edges
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        // Mouse interaction (scatter effect)
        const dx = mouseX - p.x;
        const dy = mouseY - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const maxDist = 200;

        if (dist < maxDist) {
          const force = (maxDist - dist) / maxDist;
          const angle = Math.atan2(dy, dx);
          // Push away from mouse
          p.x -= Math.cos(angle) * force * 8;
          p.y -= Math.sin(angle) * force * 8;
          
          // Speed up when near mouse
          p.vx += Math.cos(angle) * -0.05;
          p.vy += Math.sin(angle) * -0.05;
        } else {
          // Slowly return to normal speed
          p.vx *= 0.99;
          p.vy *= 0.99;
          
          // Add some random drift
          p.vx += (Math.random() - 0.5) * 0.01;
          p.vy += (Math.random() - 0.5) * 0.01;
        }

        // Draw particle
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.6;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
      });

      // Draw connections
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.05)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 100) {
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
          }
        }
      }
      ctx.stroke();

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 z-0 pointer-events-none"
    />
  );
}
