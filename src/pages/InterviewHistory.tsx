import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import request from '../api/request';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Play, FileText, Trash2, Calendar, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function InterviewHistory() {
  const [history, setHistory] = useState<any[]>([]);
  const [reportScores, setReportScores] = useState<Record<number, number>>({});
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const navigate = useNavigate();

  const fetchHistory = async () => {
    try {
      const res = await request.get('/interview/session/list');
      const items = res || [];
      setHistory(items);

      // Note: We used to fetch actual report scores for all completed sessions here,
      // but it caused an N+1 query problem, spamming the backend. 
      // We will rely on the list API providing the score, or omit it until viewed.
    } catch (error) {
      console.error('Failed to fetch history', error);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const confirmDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      await request.delete(`/interview/session/${deleteId}`);
      toast.success('删除成功');
      fetchHistory();
    } catch (error) {
      console.error('Delete failed', error);
      toast.error('删除失败');
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  // Group by date
  const groupedHistory = history.reduce((acc: any, curr: any) => {
    const date = new Date(curr.createTime);
    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));
    const isThisWeek = date >= startOfWeek && !isToday;

    let group = '更早';
    if (isToday) group = '今天';
    else if (isThisWeek) group = '本周';

    if (!acc[group]) acc[group] = [];
    acc[group].push(curr);
    return acc;
  }, {});

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">历史记录</h1>
        <Button onClick={() => navigate('/interview/start')}>
          <Play className="mr-2 h-4 w-4" /> 开始新面试
        </Button>
      </div>

      {history.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-lg border border-dashed">
          <Calendar className="mx-auto h-12 w-12 text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">暂无面试记录</h3>
          <p className="text-gray-500 mt-1 mb-6">快去开始你的第一场模拟面试吧</p>
          <Button onClick={() => navigate('/interview/start')}>开始面试</Button>
        </div>
      ) : (
        <div className="space-y-8">
          {['今天', '本周', '更早'].map((group) => {
            const items = groupedHistory[group];
            if (!items || items.length === 0) return null;

            return (
              <div key={group} className="space-y-4">
                <h2 className="text-lg font-semibold text-gray-700 border-b pb-2">{group}</h2>
                <div className="space-y-4">
                  {items.map((item: any) => (
                    <Card key={item.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4 flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <h3 className="font-bold text-lg">{item.title}</h3>
                            <span className={`px-2 py-0.5 text-xs rounded-full ${
                              item.difficulty === '初级' ? 'bg-green-100 text-green-700' :
                              item.difficulty === '中级' ? 'bg-blue-100 text-blue-700' :
                              'bg-purple-100 text-purple-700'
                            }`}>
                              {item.difficulty}
                            </span>
                            {item.status === 1 ? (
                              <span className="px-2 py-0.5 text-xs rounded-full bg-orange-100 text-orange-700">进行中</span>
                            ) : (
                              <span className="px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-700">已结束</span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span>{new Date(item.createTime).toLocaleString()}</span>
                            {(item.status === 2 || item.status === 'completed' || item.status === 3) && (reportScores[item.id] != null || item.totalScore != null || item.evaluateScore != null || item.score != null) && (
                              <span className="font-medium text-primary">得分: {reportScores[item.id] ?? item.totalScore ?? item.evaluateScore ?? item.score}</span>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {item.status === 1 && (
                            <Button variant="secondary" onClick={() => navigate(`/interview/chat/${item.id}`)}>
                              继续面试
                            </Button>
                          )}
                          {item.status === 2 && (
                            <Button variant="outline" onClick={() => navigate(`/interview/report/${item.id}`, { state: { sessionInfo: item } })}>
                              <FileText className="mr-2 h-4 w-4" /> 查看报告
                            </Button>
                          )}
                          <Button variant="ghost" className="text-red-500 hover:text-red-700" onClick={() => setDeleteId(item.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>删除记录</DialogTitle>
            <DialogDescription>
              确定要删除这条面试记录吗？此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)} disabled={isDeleting}>
              取消
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={isDeleting}>
              {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
