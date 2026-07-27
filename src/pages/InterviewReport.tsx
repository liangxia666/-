import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import request from '../api/request';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Loader2, Download, ChevronDown, ChevronUp, Star, Target } from 'lucide-react';
import { toast } from 'sonner';

interface ReportItem {
  questionReportId?: number;
  questionText: string;
  userAnswer: string;
  score: number;
  comment: string;
  isCorrect: boolean;
  bookmarked?: boolean;
}

interface ReportData {
  totalScore: number;
  questionCount: number;
  correctCount: number;
  correctRate: string;
  items: ReportItem[];
  scoringComplete?: boolean;
}

export default function InterviewReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [report, setReport] = useState<ReportData | null>(location.state?.reportData || null);
  const [sessionInfo, setSessionInfo] = useState<any>(location.state?.sessionInfo || null);
  const [loading, setLoading] = useState(() => {
    const initialReport = location.state?.reportData;
    if (!initialReport) return true;
    if (!initialReport.scoringComplete) return true;
    return false;
  });
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

  const [weaknessData, setWeaknessData] = useState<any>(null);
  const [weaknessLoading, setWeaknessLoading] = useState(false);
  const [weaknessExpanded, setWeaknessExpanded] = useState<Set<number>>(new Set());

  const handleBookmark = async (e: React.MouseEvent, index: number, questionReportId?: number) => {
    e.stopPropagation();
    if (!questionReportId) {
      toast.error('题目ID不存在，无法收藏');
      return;
    }
    try {
      const res = await request.post(`/interview/report/bookmark/${questionReportId}`);
      setReport(prev => {
        if (!prev) return prev;
        const newItems = [...prev.items];
        newItems[index] = { ...newItems[index], bookmarked: !!res };
        return { ...prev, items: newItems };
      });
      toast.success(res ? '已收藏' : '已取消收藏');
    } catch (err) {
      console.error(err);
      toast.error('操作失败');
    }
  };

  const handleWeaknessTraining = async () => {
    if (!id) return;
    if (weaknessData) {
      // 接口有缓存：同一面试重复调用秒返回
      return;
    }
    setWeaknessLoading(true);
    try {
      const res = await request.get(`/interview/report/weakness-training/${id}`, {
        timeout: 120000
      });
      let parsed = res;
      if (typeof res === 'string') {
        try {
          parsed = JSON.parse(res);
        } catch (e) {
          console.error('Failed to parse weakness data', e);
        }
      } else if (res && typeof (res as any).data === 'string') {
        try {
          parsed = JSON.parse((res as any).data);
        } catch (e) {
          console.error('Failed to parse weakness data', e);
        }
      }

      if (parsed) {
        if (parsed.weaknessType === '暂无薄弱项' || (!parsed.questions || parsed.questions.length === 0)) {
          toast.info('本次面试无错题，无需训练');
        }
        setWeaknessData(parsed);
      }
    } catch (err) {
      console.error(err);
      toast.error('获取专项训练失败');
    } finally {
      setWeaknessLoading(false);
    }
  };

  const toggleWeaknessExpand = (index: number) => {
    setWeaknessExpanded(prev => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const fetchSessionInfo = async () => {
      if (sessionInfo) return; // Skip if we already have it from location.state
      try {
        // Fetch session info for title and date
        const listRes = await request.get('/interview/session/list');
        const session = listRes?.find((s: any) => s.id.toString() === id);
        if (session) setSessionInfo(session);
      } catch (error) {
        console.error('Failed to load session info', error);
      }
    };

    const fetchReport = async () => {
      try {
        const reportRes = await request.post(`/interview/report/${id}`);

        if (!reportRes.scoringComplete) {
          timeoutId = setTimeout(() => fetchReport(), 3000);
          return;
        }

        setReport(reportRes);
        setLoading(false);
      } catch (error) {
        console.error('Failed to load report', error);
        toast.error('加载报告失败');
        setLoading(false);
      }
    };

    fetchSessionInfo();

    const initialReport = location.state?.reportData;
    if (!initialReport || !initialReport.scoringComplete) {
      setLoading(true);
      fetchReport();
    } else {
      setLoading(false);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [id, location.state]);

  const hasExpandedRef = useRef(false);

  // Expand all items by default when report is loaded
  useEffect(() => {
    if (!loading && report && report.items && !hasExpandedRef.current) {
      setExpandedItems(new Set(report.items.map((_, i) => i)));
      hasExpandedRef.current = true;
    }
  }, [report, loading]);

  const toggleExpand = (index: number) => {
    setExpandedItems(prev => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const handleExport = () => {
    const token = localStorage.getItem('token');
    const url = `/api/interview/report/export/${id}?token=${token}`;
    window.open(url, '_blank');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-8rem)]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-gray-500">正在生成报告...</span>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-8rem)]">
        <p className="text-gray-500 mb-4">未能获取到报告数据</p>
        <Button onClick={() => navigate('/interview/start')}>返回开始面试</Button>
      </div>
    );
  }

  const getScoreColor = (score: number) => {
    if (score < 60) return 'text-red-500';
    if (score <= 80) return 'text-orange-500';
    return 'text-green-500';
  };

  const overallScore = report ? (report.totalScore ?? (report as any).evaluateScore ?? (report as any).score ?? 0) : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-lg shadow-sm border">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{sessionInfo?.title || '面试报告'}</h1>
          <p className="text-sm text-gray-500 mt-1">
            创建时间：{sessionInfo?.createTime ? new Date(sessionInfo.createTime).toLocaleString() : '未知'}
          </p>
        </div>
        <Button onClick={handleExport} variant="outline" className="flex items-center gap-2">
          <Download className="w-4 h-4" />
          导出PDF
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-gray-500 mb-2">综合得分</p>
            <p className={`text-4xl font-bold ${getScoreColor(overallScore)}`}>
              {overallScore}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-gray-500 mb-2">答题数量</p>
            <p className="text-3xl font-bold text-gray-900">{report.questionCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-gray-500 mb-2">答对数量</p>
            <p className="text-3xl font-bold text-gray-900">{report.correctCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-gray-500 mb-2">正确率</p>
            <p className="text-3xl font-bold text-gray-900">{report.correctRate}</p>
          </CardContent>
        </Card>
      </div>

      {/* Question Details */}
      <Card>
        <CardHeader>
          <CardTitle>题目详情</CardTitle>
        </CardHeader>
        <CardContent className="space-y-0 p-0">
          {report.items?.map((item, index) => (
            <div key={index} className="border-b last:border-0">
              <div 
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => toggleExpand(index)}
              >
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-lg">Q{index + 1}</span>
                  {item.isCorrect ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      ✓ 正确
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      ✗ 错误
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-8 w-8 ${item.bookmarked ? 'text-yellow-500 hover:text-yellow-600' : 'text-gray-400 hover:text-yellow-500'}`}
                    onClick={(e) => handleBookmark(e, index, item.questionReportId)}
                    title={item.bookmarked ? "取消收藏" : "收藏题目"}
                  >
                    <Star className={`w-5 h-5 ${item.bookmarked ? 'fill-current' : ''}`} />
                  </Button>
                  <span className="font-medium text-gray-700">得分: {item.score}</span>
                  {expandedItems.has(index) ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </div>
              </div>
              
              {expandedItems.has(index) && (
                <div className="px-4 pb-6 space-y-4 animate-in slide-in-from-top-2 duration-200">
                  <div className="bg-gray-100 p-4 rounded-md">
                    <p className="text-sm font-medium text-gray-500 mb-1">面试问题：</p>
                    <p className="text-gray-900 whitespace-pre-wrap">{item.questionText}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">我的回答：</p>
                    <p className="text-gray-900 whitespace-pre-wrap">{item.userAnswer || '未回答'}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">AI 评价：</p>
                    <p className="text-sm text-gray-600 italic whitespace-pre-wrap">{item.comment}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
          {(!report.items || report.items.length === 0) && (
            <div className="p-8 text-center text-gray-500">
              暂无题目详情
            </div>
          )}
        </CardContent>
      </Card>

      {/* Weakness Training */}
      {report.items && report.items.some(item => !item.isCorrect || item.score < 60) && (
        <Card className="border-amber-200 shadow-sm overflow-hidden">
          <div className="bg-amber-50 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-amber-900 flex items-center gap-2">
                <Target className="w-5 h-5 text-amber-600" />
                薄弱项专项训练
              </h2>
              <p className="text-sm text-amber-700 mt-1">
                根据本次面试的错题和薄弱点，AI 为您生成针对性的专项练习
              </p>
            </div>
            <Button
              className="bg-amber-600 hover:bg-amber-700 text-white shrink-0"
              onClick={handleWeaknessTraining}
              disabled={weaknessLoading}
            >
              {weaknessLoading ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> 加载中...</>
              ) : weaknessData ? '重新查看训练' : '薄弱项训练'}
            </Button>
          </div>

          {weaknessData && (
            <div className="p-6 border-t border-amber-100 bg-white">
              {/* 薄弱领域标签 */}
              <div className="mb-4 inline-flex items-center gap-2 bg-amber-100 text-amber-900 px-3 py-1.5 rounded-md text-sm font-semibold border border-amber-200">
                <span>薄弱领域：</span>
                <span>{weaknessData.weaknessType || '暂无薄弱项'}</span>
              </div>

              {weaknessData.questions && weaknessData.questions.length > 0 ? (
                /* 题目列表，折叠面板 */
                <div className="space-y-3 mt-4">
                  {weaknessData.questions.map((q: any, i: number) => (
                    <div key={i} className="border border-amber-200 rounded-lg overflow-hidden bg-white">
                      <div
                        className="bg-amber-50/60 p-4 flex justify-between items-center cursor-pointer hover:bg-amber-100/60 transition-colors"
                        onClick={() => toggleWeaknessExpand(i)}
                      >
                        <span className="font-semibold text-gray-900">
                          {i + 1}. {q.question}
                        </span>
                        <div className="flex items-center text-sm text-amber-600/80 shrink-0 ml-4">
                          {!weaknessExpanded.has(i) && <span className="mr-1">查看解析</span>}
                          {weaknessExpanded.has(i) ? (
                            <ChevronUp className="w-5 h-5" />
                          ) : (
                            <ChevronDown className="w-5 h-5" />
                          )}
                        </div>
                      </div>
                      {weaknessExpanded.has(i) && (
                        <div className="p-4 bg-white border-t border-amber-100 animate-in slide-in-from-top-2 duration-200">
                          {q.referenceAnswer ? (
                            <p className="text-gray-700 text-sm whitespace-pre-wrap">{q.referenceAnswer}</p>
                          ) : null}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm mt-2">本次面试无错题，无需训练</p>
              )}
            </div>
          )}
        </Card>
      )}

      {/* Bottom Actions */}
      <div className="flex justify-center gap-4 pt-4">
        <Button size="lg" onClick={() => navigate('/interview/start')}>
          再来一次
        </Button>
        <Button size="lg" variant="outline" onClick={() => navigate('/interview/history')}>
          查看历史
        </Button>
      </div>
    </div>
  );
}
