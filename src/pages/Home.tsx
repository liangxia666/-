import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import request from '../api/request';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { FileText, Play, Activity, Target, TrendingUp, FileUp, Award, Clock, PlayCircle } from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export default function Home() {
  const { userInfo } = useAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [recentInterviews, setRecentInterviews] = useState<any[]>([]);
  const [reportScores, setReportScores] = useState<Record<number, number>>({});
  const [resumeCount, setResumeCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, listRes, resumeRes] = await Promise.all([
          request.get('/interview/session/stats'),
          request.get('/interview/session/list'),
          request.get('/resume/list'),
        ]);
        setStats(statsRes);
        const recent = listRes?.slice(0, 5) || [];
        setRecentInterviews(recent);
        setResumeCount(resumeRes?.length || 0);

        // Fetch report score for completed recent interviews
        const completedRecent = recent.filter(
          (interview: any) => interview.status === 2 || interview.status === 'completed' || interview.status === 3
        );
        // Only fetch report for the very latest completed interview to avoid N+1 queries
        if (completedRecent.length > 0) {
          const latestInterview = completedRecent[0];
          try {
            const reportRes = await request.post(`/interview/report/${latestInterview.id}`);
            if (reportRes) {
              const score = reportRes.totalScore ?? reportRes.score ?? reportRes.evaluateScore;
              if (score != null) {
                setReportScores(prev => ({ ...prev, [latestInterview.id]: score }));
              }
            }
          } catch (err) {
            console.error(`Failed to fetch report for ${latestInterview.id}`, err);
          }
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data', error);
      }
    };
    fetchData();
  }, []);

  const scoreTrends = stats?.scoreTrends || [];
  
  const latestCompletedInterview = recentInterviews.find(
    (i: any) => i.status === 2 || i.status === 'completed' || i.status === 3
  );
  const recentScore = latestCompletedInterview 
    ? (reportScores[latestCompletedInterview.id] ?? latestCompletedInterview.totalScore ?? latestCompletedInterview.evaluateScore ?? latestCompletedInterview.score ?? 0)
    : (scoreTrends.length > 0 ? scoreTrends[scoreTrends.length - 1].score : 0);

  const readinessScore = useMemo(() => {
    if (!stats) return 0;
    
    // 1. 基础权重 (20%): 有简历即得20分
    const baseScore = resumeCount > 0 ? 20 : 0;
    
    // 2. 经验权重 (30%): 每场面试5分，最高30分 (6场满分)
    const experienceScore = Math.min((stats.totalCount || 0) * 5, 30);
    
    // 3. 能力权重 (50%): 平均分折算 (avgScore * 0.5)
    const abilityScore = (stats.avgScore || 0) * 0.5;
    
    // 最终得分封顶 100
    return Math.min(Math.round(baseScore + experienceScore + abilityScore), 100);
  }, [stats, resumeCount]);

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
    <div className="space-y-8 pb-12">
      {/* Welcome Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:col-span-2 glass-card p-8 rounded-3xl relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -mr-32 -mt-32 group-hover:bg-primary/20 transition-colors duration-500" />
          <div className="relative z-10">
            <h1 className="text-3xl font-bold mb-4 tracking-tight">
              欢迎回来, <span className="text-primary">{userInfo?.nickname || '同学'}</span> 👋
            </h1>
            <p className="text-muted-foreground mb-8 max-w-md leading-relaxed text-lg">
              今天也是提升面试技巧的好日子。我们为你准备了针对性的练习建议，助你早日拿到心仪 Offer。
            </p>
            <div className="flex flex-wrap gap-4">
              <Button 
                size="lg" 
                className="rounded-2xl px-8 bg-primary hover:bg-primary/90 neon-glow transition-all duration-300"
                onClick={() => navigate('/interview/start')}
              >
                <Play className="mr-2 h-5 w-5" /> 开始模拟面试
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                className="rounded-2xl px-8 border-primary/20 hover:bg-primary/5 transition-all duration-300"
                onClick={() => navigate('/resume')}
              >
                <FileUp className="mr-2 h-5 w-5" /> 优化我的简历
              </Button>
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-8 rounded-3xl flex flex-col justify-between group"
        >
          <div className="flex justify-between items-start">
            <div className="p-3 bg-primary/10 rounded-2xl text-primary group-hover:scale-110 transition-transform duration-300">
              <Activity className="h-6 w-6" />
            </div>
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Live Status</span>
          </div>
          <div>
            <div className="text-4xl font-bold mb-1 tracking-tighter">{readinessScore}%</div>
            <p className="text-sm text-muted-foreground">面试准备度评分</p>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 mt-4 overflow-hidden">
            <div 
              className="bg-primary h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(6,182,212,0.5)]" 
              style={{ width: `${readinessScore}%` }}
            />
          </div>
        </motion.div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: '累计面试', value: stats?.totalCount || 0, icon: PlayCircle, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: '平均得分', value: stats?.avgScore?.toFixed(1) || 0, icon: Award, color: 'text-amber-500', bg: 'bg-amber-500/10' },
          { label: '我的简历', value: resumeCount, icon: FileText, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: '最近得分', value: recentScore, icon: TrendingUp, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + index * 0.1 }}
            className="glass-card p-6 rounded-3xl group hover:neon-glow transition-all duration-300"
          >
            <div className="flex items-center gap-4">
              <div className={cn("p-3 rounded-2xl transition-transform duration-300 group-hover:scale-110", stat.bg, stat.color)}>
                <stat.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground font-medium">{stat.label}</p>
                <p className="text-2xl font-bold tracking-tight">{stat.value}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts & Recent Interviews */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6 }}
          className="lg:col-span-2 glass-card rounded-3xl overflow-hidden"
        >
          <div className="p-6 border-b border-border/40 flex items-center justify-between">
            <h3 className="font-bold text-lg">得分趋势</h3>
            <TrendingUp className="h-5 w-5 text-primary" />
          </div>
          <div className="p-6">
            {scoreTrends.length > 0 ? (
              <ReactECharts option={chartOption} style={{ height: '350px' }} />
            ) : (
              <div className="h-[350px] flex flex-col items-center justify-center text-muted-foreground gap-4">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center">
                  <Activity className="h-8 w-8 opacity-20" />
                </div>
                <p>暂无面试记录，快去开始第一场面试吧</p>
              </div>
            )}
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.7 }}
          className="glass-card rounded-3xl overflow-hidden"
        >
          <div className="p-6 border-b border-border/40 flex items-center justify-between">
            <h3 className="font-bold text-lg">最近面试</h3>
            <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/10" onClick={() => navigate('/interview/history')}>
              查看全部
            </Button>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {recentInterviews.length > 0 ? (
                recentInterviews.map((interview, idx) => (
                  <motion.div 
                    key={interview.id} 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.8 + idx * 0.1 }}
                    className="flex items-center justify-between p-4 rounded-2xl bg-accent/30 hover:bg-accent/50 transition-colors group cursor-pointer"
                    onClick={() => navigate(interview.status === 1 ? `/interview/chat/${interview.id}` : `/interview/report/${interview.id}`, { state: { sessionInfo: interview } })}
                  >
                    <div className="flex-1 min-w-0 mr-4">
                      <p className="font-semibold text-sm truncate">{interview.title}</p>
                      <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                        <span className="px-2 py-0.5 bg-primary/10 text-primary rounded-full font-medium">{interview.difficulty}</span>
                        <span>{new Date(interview.createTime).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {interview.status === 1 ? (
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                          <Play className="h-4 w-4 fill-current" />
                        </div>
                      ) : (
                        <div className="text-right">
                          <span className="font-bold text-primary text-lg">
                            {reportScores[interview.id] ?? interview.totalScore ?? interview.evaluateScore ?? interview.score}
                          </span>
                          <span className="text-[10px] text-muted-foreground ml-0.5">pts</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="text-center text-muted-foreground py-12">
                  <PlayCircle className="h-12 w-12 mx-auto mb-4 opacity-10" />
                  <p>暂无记录</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
