import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import request from '../api/request';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Loader2, Download, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';

interface ReportItem {
  questionText: string;
  userAnswer: string;
  score: number;
  comment: string;
  isCorrect: boolean;
}

interface ReportData {
  totalScore: number;
  questionCount: number;
  correctCount: number;
  correctRate: string;
  items: ReportItem[];
}

export default function InterviewReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [report, setReport] = useState<ReportData | null>(location.state?.reportData || null);
  const [sessionInfo, setSessionInfo] = useState<any>(null);
  const [loading, setLoading] = useState(!report);
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

  useEffect(() => {
    const fetchReportAndSession = async () => {
      try {
        // Fetch session info for title and date
        const listRes = await request.get('/interview/session/list');
        const session = listRes?.find((s: any) => s.id.toString() === id);
        if (session) setSessionInfo(session);

        // Fetch report if not passed via state
        if (!report) {
          const reportRes = await request.post(`/interview/report/${id}`);
          setReport(reportRes);
        }
      } catch (error) {
        console.error('Failed to load report', error);
        toast.error('加载报告失败');
      } finally {
        setLoading(false);
      }
    };

    fetchReportAndSession();
  }, [id, report]);

  // Expand all items by default when report is loaded
  useEffect(() => {
    if (report && report.items && expandedItems.size === 0) {
      setExpandedItems(new Set(report.items.map((_, i) => i)));
    }
  }, [report]);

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
            <p className={`text-4xl font-bold ${getScoreColor(report.totalScore)}`}>
              {report.totalScore}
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
