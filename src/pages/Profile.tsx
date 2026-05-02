import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import request from '../api/request';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Edit2, Save, Upload, User, Phone, Activity, Target, TrendingUp, X, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { toast } from 'sonner';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export default function Profile() {
  const { userInfo, fetchUserInfo, updateUserInfo, clearToken, isLoading } = useAuthStore();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [nickname, setNickname] = useState(userInfo?.nickname || '');
  const [previewAvatar, setPreviewAvatar] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchUserInfo();
  }, [fetchUserInfo]);

  useEffect(() => {
    if (!isEditing && userInfo) {
      setNickname(userInfo.nickname || '');
      setPreviewAvatar(null);
      setSelectedFile(null);
    }
  }, [userInfo, isEditing]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await request.get('/interview/session/stats');
        setStats(res);
      } catch (error) {
        console.error('Failed to fetch stats', error);
      }
    };
    fetchStats();
  }, []);

  const handleEditClick = () => {
    setIsEditing(true);
  };

  const handleCancelClick = () => {
    setIsEditing(false);
    if (previewAvatar) {
      URL.revokeObjectURL(previewAvatar);
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('仅支持图片格式');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('图片大小不能超过 5MB');
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewAvatar(objectUrl);
  };

  const handleSave = async () => {
    if (!nickname.trim()) {
      toast.error('昵称不能为空');
      return;
    }

    setIsSaving(true);
    try {
      let finalAvatarUrl = userInfo?.avatar || '';

      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        const res = await request.post('/user/avatar', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        finalAvatarUrl = res as unknown as string;
      }

      await request.put('/user/update', {
        nickname,
        avatar: finalAvatarUrl,
      });

      updateUserInfo({ nickname, avatar: finalAvatarUrl });
      toast.success('更新成功');
      setIsEditing(false);
      if (previewAvatar) {
        URL.revokeObjectURL(previewAvatar);
      }
    } catch (error) {
      console.error('Update failed', error);
      toast.error('保存失败，请重试');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await request.post('/user/logout');
      clearToken();
      navigate('/');
      toast.success('已退出登录');
    } catch (error) {
      console.error('Logout failed', error);
      toast.error('退出登录失败');
    }
  };

  const maskPhone = (phone?: string) => {
    if (!phone) return '未绑定手机号';
    return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
  };

  const scoreTrends = stats?.scoreTrends || [];
  const chartOption = {
    backgroundColor: 'transparent',
    tooltip: { 
      trigger: 'axis',
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      borderColor: 'rgba(6, 182, 212, 0.2)',
      textStyle: { color: '#fff' }
    },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: scoreTrends.map((item: any) => item.date),
      axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.2)' } },
      axisLabel: { color: '#94a6b8' }
    },
    yAxis: { 
      type: 'value', 
      min: 0, 
      max: 100,
      splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)', type: 'dashed' } },
      axisLabel: { color: '#94a6b8' }
    },
    series: [
      {
        data: scoreTrends.map((item: any) => item.score),
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: { width: 4, color: '#06b6d4' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(6, 182, 212, 0.3)' },
              { offset: 1, color: 'rgba(6, 182, 212, 0)' },
            ],
          },
        },
        itemStyle: { color: '#06b6d4', borderWidth: 2, borderColor: '#fff' },
      },
    ],
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12 min-h-[600px]">
      {isLoading && !userInfo ? (
        <div className="flex flex-col items-center justify-center h-[400px] gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-muted-foreground animate-pulse">正在加载个人信息...</p>
        </div>
      ) : (
        <>
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-between items-end px-2"
          >
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-gradient">个人中心</h1>
          <p className="text-muted-foreground mt-2">管理您的个人信息与面试数据</p>
        </div>
        <Button 
          variant="outline" 
          className="rounded-xl border-destructive/20 text-destructive hover:bg-destructive/10 transition-all duration-300" 
          onClick={handleLogout}
        >
          <LogOut className="mr-2 h-4 w-4" /> 退出登录
        </Button>
      </motion.div>

      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <div className="glass-card rounded-3xl overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32" />
          
          <div className="p-8 flex flex-col md:flex-row items-center md:items-start gap-10 relative z-10">
            <div className="relative group w-40 h-40 shrink-0">
              <Avatar className="h-40 w-40 border-4 border-background shadow-2xl ring-1 ring-primary/20">
                <AvatarImage src={previewAvatar || userInfo?.avatar || ''} alt={userInfo?.nickname || 'User'} className="object-cover" />
                <AvatarFallback className="text-5xl font-bold bg-primary/10 text-primary">
                  {userInfo?.nickname?.charAt(0).toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              {isEditing && (
                <div 
                  className="absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer backdrop-blur-sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-8 w-8 mb-2 text-white" />
                  <span className="text-white text-xs font-medium">更换头像</span>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={fileInputRef}
                onChange={handleAvatarChange}
              />
            </div>

            <div className="flex-1 space-y-8 w-full pt-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    {isEditing ? (
                      <Input
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        className="max-w-md h-12 text-lg font-medium bg-background/50 border-primary/20 rounded-xl focus:ring-primary/30"
                        placeholder="请输入昵称"
                        disabled={isSaving}
                      />
                    ) : (
                      <h2 className="text-4xl font-bold tracking-tight text-foreground">{userInfo?.nickname || '未设置昵称'}</h2>
                    )}
                    {!isEditing && (
                      <div className="px-3 py-1 bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider rounded-lg border border-primary/20 shadow-[0_0_10px_rgba(6,182,212,0.1)]">
                        {Number(userInfo?.role) === 1 ? '管理员' : '普通用户'}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-4 text-muted-foreground">
                    <p className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-primary/60" />
                      {maskPhone(userInfo?.phone)}
                    </p>
                    <p className="flex items-center gap-2 text-sm">
                      <User className="h-4 w-4 text-primary/60" />
                      UID: {userInfo?.id || '---'}
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  {!isEditing ? (
                    <Button onClick={handleEditClick} className="rounded-xl px-6 bg-primary hover:bg-primary/90 neon-glow">
                      <Edit2 className="mr-2 h-4 w-4" /> 编辑资料
                    </Button>
                  ) : (
                    <>
                      <Button variant="ghost" onClick={handleCancelClick} className="rounded-xl px-6 hover:bg-accent" disabled={isSaving}>
                        取消
                      </Button>
                      <Button onClick={handleSave} className="rounded-xl px-6 bg-primary hover:bg-primary/90 neon-glow" disabled={isSaving}>
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />} 保存修改
                      </Button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-accent/30 border border-border/40 flex items-center gap-4">
                  <div className="p-2 bg-primary/10 rounded-xl text-primary">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">账号状态</p>
                    <p className="text-sm font-bold">正常运行中</p>
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-accent/30 border border-border/40 flex items-center gap-4">
                  <div className="p-2 bg-cyan-500/10 rounded-xl text-cyan-500">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">最近活跃</p>
                    <p className="text-sm font-bold">刚刚</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-6"
      >
        <h2 className="text-xl font-bold tracking-tight px-2">我的数据概览</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: '总面试次数', value: stats?.totalCount || 0, icon: Activity, color: 'text-blue-500', bg: 'bg-blue-500/10' },
            { label: '平均得分', value: stats?.avgScore?.toFixed(1) || 0, icon: Target, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
            { label: '最高得分', value: scoreTrends.length > 0 ? Math.max(...scoreTrends.map((s: any) => s.score)) : 0, icon: TrendingUp, color: 'text-orange-500', bg: 'bg-orange-500/10' },
          ].map((stat, idx) => (
            <div key={idx} className="glass-card p-6 rounded-3xl group hover:neon-glow transition-all duration-300">
              <div className="flex items-center gap-4">
                <div className={cn("p-3 rounded-2xl transition-transform duration-300 group-hover:scale-110", stat.bg, stat.color)}>
                  <stat.icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground font-medium">{stat.label}</p>
                  <p className="text-3xl font-bold tracking-tight">{stat.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="glass-card rounded-3xl overflow-hidden">
          <div className="p-6 border-b border-border/40 flex items-center justify-between">
            <h3 className="font-bold text-lg">得分趋势分析</h3>
            <TrendingUp className="h-5 w-5 text-primary" />
          </div>
          <div className="p-6">
            {scoreTrends.length > 0 ? (
              <ReactECharts option={chartOption} style={{ height: '400px' }} />
            ) : (
              <div className="h-[400px] flex flex-col items-center justify-center text-muted-foreground gap-4 border-2 border-dashed border-border/40 rounded-2xl">
                <Activity className="h-12 w-12 opacity-10" />
                <p>暂无足够的数据生成趋势图</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
        </>
      )}
    </div>
  );
}
