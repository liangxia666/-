import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import request from '../api/request';
import { createSSE } from '../utils/sse';
import { startPoll } from '../utils/poll';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Loader2, Play } from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import Markdown from 'react-markdown';

export default function ResumeAnalyze() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<number>(0);
  const [aiText, setAiText] = useState('');
  const [scoreData, setScoreData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const sseCleanupRef = useRef<(() => void) | null>(null);
  const pollCleanupRef = useRef<(() => void) | null>(null);
  const textContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const statusRes = await request.get(`/resume/status/${id}`);
        const currentStatus = statusRes as unknown as number;
        setStatus(currentStatus);

        if (currentStatus === 1) {
          // Mode A: Start SSE
          startSSE();
        } else if (currentStatus === 2) {
          // Mode B: Fetch existing text, start polling
          const detailRes = await request.get(`/resume/detail/${id}`);
          setAiText((detailRes as any)?.aiResult || '');
          startPolling();
        } else if (currentStatus === 3) {
          // Mode C: Fetch all
          const detailRes = await request.get(`/resume/detail/${id}`);
          if ((detailRes as any)?.score) {
            try {
              setScoreData(JSON.parse((detailRes as any).score));
            } catch (e) {
              console.error('Failed to parse score', e);
            }
          }
          
          // Fetch report string
          try {
            const reportRes = await request.get(`/resume/report/${id}`);
            setAiText(typeof reportRes === 'string' ? reportRes : ((reportRes as any)?.aiResult || (reportRes as any)?.report || ''));
          } catch (e) {
            console.error('Failed to fetch report', e);
          }
        }
      } catch (error) {
        console.error('Failed to init analyze', error);
      } finally {
        setLoading(false);
      }
    };
    init();

    return () => {
      sseCleanupRef.current?.();
      pollCleanupRef.current?.();
    };
  }, [id]);

  useEffect(() => {
    if (textContainerRef.current) {
      textContainerRef.current.scrollTop = textContainerRef.current.scrollHeight;
    }
  }, [aiText]);

  const startSSE = () => {
    sseCleanupRef.current = createSSE(`/api/resume/ai/stream/${id}`, {
      onMessage: (data: string) => {
        setAiText((prev) => prev + data);
      },
      onDone: () => {
        setStatus(2);
        startPolling();
      },
      onError: (err: any) => {
        console.error('SSE Error', err);
      }
    });
  };

  const startPolling = () => {
    pollCleanupRef.current = startPoll(async () => {
      try {
        const res = await request.get(`/resume/detail/${id}`);
        const currentStatus = (res as any)?.status;
        if (currentStatus === 3) {
          setStatus(3);
          if ((res as any)?.score) {
            setScoreData(JSON.parse((res as any).score));
          }
          pollCleanupRef.current?.();
          
          // Fetch report string once done
          try {
            const reportRes = await request.get(`/resume/report/${id}`);
            setAiText(typeof reportRes === 'string' ? reportRes : ((reportRes as any)?.aiResult || (reportRes as any)?.report || ''));
          } catch (e) {
            console.error('Failed to fetch report', e);
          }
        } else if (currentStatus === -1) {
          setStatus(-1);
          pollCleanupRef.current?.();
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

    return (
      <div className="prose prose-sm max-w-none">
        <Markdown>{aiText}</Markdown>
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
      </div>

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
            {status === 3 && scoreData ? (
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
    </div>
  );
}
