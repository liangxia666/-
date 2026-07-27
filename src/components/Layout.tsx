import { useEffect, useRef, useState } from 'react';
import { Outlet, useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { ChevronDown, LogOut, Settings, User } from 'lucide-react';
import logoImg from '../assets/images/ai_mic_logo_1784945685862.jpg';
import { cn } from '../lib/utils';
import request from '../api/request';
import { toast } from 'sonner';

export default function Layout() {
  const { token, userInfo, fetchUserInfo, clearToken } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!token) {
      toast.error('请先登录后再进行操作！');
      navigate('/');
    } else if (!userInfo) {
      fetchUserInfo();
    }
  }, [token, userInfo, navigate, fetchUserInfo]);

  const handleLogout = async () => {
    console.log('Logging out...');
    try {
      await request.post('/user/logout');
      clearToken();
      navigate('/');
    } catch (error) {
      console.error('Logout failed', error);
    }
  };

  const navLinks = [
    { name: '首页', path: '/home' },
    { name: '我的简历', path: '/resume' },
    { name: '开始面试', path: '/interview/start' },
    { name: '收藏夹', path: '/bookmarks' },
    { name: '历史记录', path: '/interview/history' },
  ];

  if (userInfo && Number(userInfo.role) === 1) {
    navLinks.push({ name: '题库管理', path: '/question-bank' });
  }

  return (
    <div className="min-h-screen bg-background font-sans selection:bg-primary/20 selection:text-primary relative overflow-hidden flex flex-col">
      {/* Global Background Elements */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-cyan-500/5 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-indigo-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '4s' }} />
        
        {/* Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
      </div>

      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/60 backdrop-blur-xl supports-[backdrop-filter]:bg-background/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0 flex items-center gap-2 cursor-pointer group" onClick={() => navigate('/home')}>
                <div className="w-9 h-9 rounded-lg flex items-center justify-center shadow-lg shadow-primary/20 group-hover:scale-110 transition-transform duration-300 overflow-hidden">
                  <img src={logoImg} alt="智面Rush Logo" className="w-full h-full object-cover" />
                </div>
                <span className="text-xl font-bold tracking-tighter hidden sm:inline-block">
                  智面<span className="text-primary">Rush</span>
                </span>
              </div>
              <nav className="hidden sm:ml-10 sm:flex sm:space-x-1">
                {navLinks.map((link) => (
                  <Button
                    key={link.path}
                    variant="ghost"
                    className={cn(
                      "h-9 px-4 rounded-full text-sm font-medium transition-all duration-200",
                      location.pathname.startsWith(link.path)
                        ? "bg-primary/10 text-primary hover:bg-primary/20" 
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    )}
                    onClick={() => navigate(link.path)}
                  >
                    {link.name}
                  </Button>
                ))}
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <div className="flex items-center gap-2 p-1 pr-3 rounded-full hover:bg-accent transition-colors cursor-pointer border border-transparent hover:border-border focus:outline-none">
                    <Avatar className="h-8 w-8 border-2 border-background shadow-sm">
                      <AvatarImage src={userInfo?.avatar || ''} />
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                        {userInfo?.nickname?.substring(0, 2).toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium hidden sm:inline-block">{userInfo?.nickname || 'User'}</span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 mt-2 p-2 rounded-2xl glass-card z-[100]">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-normal p-4">
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-semibold leading-none">{userInfo?.nickname || 'User'}</p>
                        <p className="text-xs leading-none text-muted-foreground mt-1">
                          {userInfo?.phone || 'No phone'}
                        </p>
                      </div>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator className="my-2 opacity-50" />
                  <DropdownMenuItem 
                    className="rounded-xl cursor-pointer py-2 focus:bg-primary/10 focus:text-primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      fetchUserInfo();
                      navigate('/profile');
                    }}
                  >
                    <User className="mr-2 h-4 w-4" />
                    <span>个人中心</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    className="rounded-xl cursor-pointer py-2 focus:bg-primary/10 focus:text-primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate('/settings');
                    }}
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    <span>系统设置</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-2 opacity-50" />
                  <DropdownMenuItem 
                    className="rounded-xl cursor-pointer py-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleLogout();
                    }}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>退出登录</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <Outlet />
      </main>
    </div>
  );
}
