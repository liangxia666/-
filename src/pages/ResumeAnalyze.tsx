import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import request from '../api/request';
import { createSSE } from '../utils/sse';
import { startPoll } from '../utils/poll';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Loader2, Play, Wand2, ChevronDown, ChevronUp } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { toast } from 'sonner';
import ReactECharts from 'echarts-for-react';
import Markdown from 'react-markdown';

export default function ResumeAnalyze() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [status, setStatus] = useState<number>(location.state?.status ?? 0);
  const [aiText, setAiText] = useState('');
  const [scoreData, setScoreData] = useState<any>(null);
  
  // Optimization states
  const [optimizeDialogOpen, setOptimizeDialogOpen] = useState(false);
  const [jobDescription, setJobDescription] = useState('');
  const [optimizedText, setOptimizedText] = useState('');
  const [optimizing, setOptimizing] = useState(false);
  const [optimizedExpanded, setOptimizedExpanded] = useState(true);
  const [loading, setLoading] = useState(true);
  const sseCleanupRef = useRef<(() => void) | null>(null);
  const pollCleanupRef = useRef<(() => void) | null>(null);
  const textContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ignore = false;
    const init = async () => {
      try {
        let currentStatus = location.state?.status;
        
        if (currentStatus === undefined) {
          const statusRes = await request.get(`/resume/status/${id}`);
          if (ignore) return;
          currentStatus = statusRes as unknown as number;
          setStatus(currentStatus);
        }

        if (currentStatus === 1) {
          // Start SSE and polling
          startSSE();
          startPolling();
        } else if (currentStatus >= 2) {
          // Fetch existing text
          const detailRes = await request.get(`/resume/detail/${id}`);
          let text = (detailRes as any)?.report || (detailRes as any)?.aiResult || '';
          
          let parsedScore = null;
          if (text.includes('[SCORE_JSON]')) {
            const parts = text.split('[SCORE_JSON]');
            text = parts[0];
            try {
              parsedScore = JSON.parse(parts[1]);
            } catch (e) {
              console.error('Failed to parse score from text', e);
            }
          } else if ((detailRes as any)?.score) {
            try {
              let rawScore = (detailRes as any).score;
              parsedScore = typeof rawScore === 'string' ? JSON.parse(rawScore) : rawScore;
              if (typeof parsedScore === 'number' || typeof parsedScore === 'string') {
                parsedScore = { total: Number(parsedScore) };
              }
            } catch (e) {
              console.error('Failed to parse score', e);
              parsedScore = { total: Number((detailRes as any).score) || 0 };
            }
          }
          if (parsedScore) setScoreData(parsedScore);
          setAiText(text);
          fetchOptimizedResume();
        }
      } catch (error) {
        if (!ignore) {
          console.error('Failed to init analyze', error);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };
    init();

    return () => {
      ignore = true;
      sseCleanupRef.current?.();
      pollCleanupRef.current?.();
    };
  }, [id]);

  useEffect(() => {
    if (textContainerRef.current) {
      textContainerRef.current.scrollTop = textContainerRef.current.scrollHeight;
    }
  }, [aiText]);

  useEffect(() => {
    if (aiText.includes('[SCORE_JSON]')) {
      const parts = aiText.split('[SCORE_JSON]');
      const jsonStr = parts[1]?.trim();
      if (jsonStr) {
        try {
          const score = JSON.parse(jsonStr);
          setScoreData(score);
        } catch (e) {
          // Might be incomplete JSON during stream
        }
      }
    }
  }, [aiText]);

  const fetchOptimizedResume = async () => {
    try {
      const res = await request.get(`/resume/optimize/${id}`);
      if (res) {
        setOptimizedText(res as string);
        setOptimizedExpanded(false); // Default collapse if pre-existing
      }
    } catch (e) {
      console.error('Failed to fetch optimized resume', e);
    }
  };

  const handleOptimizeSubmit = async () => {
    setOptimizeDialogOpen(false);
    setOptimizedText('');
    setOptimizing(true);
    setOptimizedExpanded(true);
    
    const token = localStorage.getItem('token');
    const url = `/api/resume/optimize/stream/${id}?token=${token}${jobDescription ? `&jobDescription=${encodeURIComponent(jobDescription)}` : ''}`;
    
    try {
      const response = await fetch(url);
      if (!response.body) throw new Error('No response body');
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      
      let buffer = '';
      let isDone = false;
      
      while (!isDone) {
        const { done, value } = await reader.read();
        if (done) {
          isDone = true;
          break;
        }
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        // Keep incomplete last line in buffer
        buffer = lines.pop() || '';
        
        for (const line of lines) {
          if (line.includes('data:')) {
            let content = line.substring(line.indexOf('data:') + 5);
            if (content.startsWith(' ')) {
              content = content.slice(1);
            }
            
            if (content.includes('[DONE]')) {
              isDone = true;
              content = content.replace(/\[DONE\]/g, '');
              if (content) {
                setOptimizedText((prev) => prev + content);
              }
              break;
            } else {
              setOptimizedText((prev) => prev + content + (content.endsWith('\n') ? '' : '\n'));
            }
          }
        }
      }
      
      // Flush remaining buffer if any
      if (buffer.trim()) {
        let trimmed = buffer.trim();
        if (trimmed.startsWith('data:')) {
          trimmed = trimmed.replace(/^data:\s*/, '');
        }
        trimmed = trimmed.replace(/data:/g, '');
        if (trimmed.includes('[DONE]')) {
          trimmed = trimmed.replace(/\[DONE\]/g, '');
        }
        if (trimmed) {
          setOptimizedText((prev) => prev + trimmed);
        }
      }
    } catch (error) {
      console.error('SSE Error:', error);
      toast.error('生成优化建议失败');
    } finally {
      setOptimizing(false);
    }
  };

  const startSSE = () => {
    sseCleanupRef.current = createSSE(`/api/resume/ai/stream/${id}`, {
      onMessage: (data: string) => {
        setAiText((prev) => prev + data);
      },
      onDone: () => {
        // Handled by polling
      },
      onError: (err: any) => {
        console.error('SSE Error', err);
      }
    });
  };

  const startPolling = () => {
    pollCleanupRef.current = startPoll(async () => {
      try {
        const res = await request.get(`/resume/status/${id}`);
        const currentStatus = res as unknown as number;
        
        if (currentStatus >= 2) {
          setStatus(currentStatus);
          pollCleanupRef.current?.();
          sseCleanupRef.current?.();
          
          // Fetch final report and score
          try {
            const detailRes = await request.get(`/resume/detail/${id}`);
            let text = (detailRes as any)?.report || (detailRes as any)?.aiResult || '';
            
            let parsedScore = null;
            if (text.includes('[SCORE_JSON]')) {
              const parts = text.split('[SCORE_JSON]');
              text = parts[0];
              try {
                parsedScore = JSON.parse(parts[1]);
              } catch (e) {
                console.error('Failed to parse score from text', e);
              }
            } else if ((detailRes as any)?.score) {
              try {
                let rawScore = (detailRes as any).score;
                parsedScore = typeof rawScore === 'string' ? JSON.parse(rawScore) : rawScore;
                if (typeof parsedScore === 'number' || typeof parsedScore === 'string') {
                  parsedScore = { total: Number(parsedScore) };
                }
              } catch (e) {
                console.error('Failed to parse score', e);
                parsedScore = { total: Number((detailRes as any).score) || 0 };
              }
            }
            
            if (parsedScore) setScoreData(parsedScore);
            if (text && text !== '[SCORE_JSON]') setAiText(text);
            fetchOptimizedResume();
          } catch (e) {
            console.error('Failed to fetch final detail', e);
          }
        } else if (currentStatus === -1) {
          setStatus(-1);
          pollCleanupRef.current?.();
          sseCleanupRef.current?.();
        }
      } catch (error) {
        console.error('Poll error', error);
      }
    }, 2000);
  };

  const radarOption = scoreData ? {
    radar: {
      indicator: [
        { name: '技术深度', max: 100 },
        { name: '项目质量', max: 100 },
        { name: '表达清晰度', max: 100 },
        { name: '综合潜力', max: 100 },
      ]
    },
    series: [{
      type: 'radar',
      data: [{
        value: [
          scoreData.technical || 0,
          scoreData.project || 0,
          scoreData.clarity || 0,
          scoreData.potential || 0
        ],
        name: '能力评估',
        areaStyle: { color: 'rgba(59, 130, 246, 0.2)' },
        lineStyle: { color: '#3b82f6' },
        itemStyle: { color: '#3b82f6' }
      }]
    }]
  } : null;

  const renderAiText = () => {
    if (!aiText) return <div className="text-gray-500">正在等待 AI 分析...</div>;
    const displayText = aiText.split('[SCORE_JSON]')[0];
    return (
      <div className="prose prose-sm max-w-none">
        <Markdown>{displayText}</Markdown>
      </div>
    );
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">简历分析报告</h1>
        {status >= 2 && (
          <Button onClick={() => setOptimizeDialogOpen(true)} className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-md">
            <Wand2 className="w-4 h-4" />
            AI 简历优化
          </Button>
        )}
      </div>

      {(optimizedText || optimizing) && (
        <Card className="border-indigo-100 shadow-sm overflow-hidden animate-in fade-in slide-in-from-top-4 duration-500">
          <div 
            className="bg-indigo-50/50 p-4 flex justify-between items-center cursor-pointer hover:bg-indigo-50 transition-colors border-b border-indigo-100/50"
            onClick={() => setOptimizedExpanded(!optimizedExpanded)}
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                <Wand2 className="w-4 h-4 text-indigo-600" />
              </div>
              <div>
                <h3 className="font-semibold text-indigo-900">AI 优化建议</h3>
                <p className="text-xs text-indigo-600 mt-0.5">基于您的简历内容生成的定制化改进方案</p>
              </div>
            </div>
            {optimizedExpanded ? (
              <ChevronUp className="w-5 h-5 text-indigo-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-indigo-400" />
            )}
          </div>
          
          {optimizedExpanded && (
            <CardContent className="p-6 bg-white prose prose-sm max-w-none prose-indigo">
              {optimizedText ? (
                <Markdown>{optimizedText}</Markdown>
              ) : null}
              {optimizing && (
                <div className="flex items-center text-sm text-indigo-500 mt-4 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-indigo-500 mr-2 animate-bounce" style={{ animationDelay: '300ms' }} />
                  正在深度优化中...
                </div>
              )}
            </CardContent>
          )}
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: AI Text Analysis */}
        <Card className="flex flex-col h-[600px]">
          <CardHeader>
            <CardTitle>AI 综合分析</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto" ref={textContainerRef}>
            {renderAiText()}
            {status === 1 && (
              <div className="flex items-center text-sm text-gray-500 mt-4">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> AI 正在思考中...
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right: Radar Chart & Score */}
        <Card className="flex flex-col h-[600px]">
          <CardHeader>
            <CardTitle>能力雷达图</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center overflow-y-auto">
            {status >= 2 && scoreData ? (
              <div className="w-full flex flex-col items-center">
                <div className="text-center mb-4">
                  <div className="text-5xl font-bold text-primary">{scoreData.total || 0}</div>
                  <div className="text-sm text-gray-500 mt-1">综合得分</div>
                </div>
                <ReactECharts option={radarOption} style={{ height: '300px', width: '100%' }} />
                <div className="w-full space-y-3 mt-4 px-8 mb-8">
                  {Object.entries({
                    '综合得分': scoreData.total,
                    '技术深度': scoreData.technical,
                    '项目质量': scoreData.project,
                    '表达清晰度': scoreData.clarity,
                    '综合潜力': scoreData.potential
                  }).map(([key, val]) => (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600 font-medium">{key}</span>
                        <span className="font-bold">{val as number} 分</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${key === '综合得分' ? 'bg-primary' : 'bg-blue-400'}`} 
                          style={{ width: `${Math.min(100, Math.max(0, val as number || 0))}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="w-full px-8 mt-4">
                  <Button className="w-full" size="lg" onClick={() => navigate(`/interview/start?resumeId=${id}`)}>
                    <Play className="mr-2 h-5 w-5" /> 开始面试
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-500 space-y-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary/50" />
                <p>{status === -1 ? '评分生成失败' : '正在生成多维度评分...'}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={optimizeDialogOpen} onOpenChange={setOptimizeDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>AI 简历优化</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">目标岗位 JD (可选)</label>
              <textarea
                className="flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="在此输入目标岗位的职位描述，AI将为您提供更有针对性的优化建议..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
              />
            </div>
            <p className="text-sm text-gray-500">
              提供目标岗位 JD 可以帮助 AI 更好地对齐您的技能与岗位需求，提供更精准的修改建议。
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOptimizeDialogOpen(false)}>取消</Button>
            <Button onClick={handleOptimizeSubmit} className="bg-indigo-600 hover:bg-indigo-700 text-white">开始生成</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
