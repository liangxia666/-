import { useEffect, useState } from 'react';
import request from '../api/request';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Loader2, Trash2, BookOpen } from 'lucide-react';
import { toast } from 'sonner';

interface Bookmark {
  bookmarkId: number;
  questionReportId: number;
  questionText: string;
  userAnswer: string;
  score: number;
  comment: string;
  isCorrect: boolean;
  sessionId: number;
  sessionTitle: string;
  bookmarkTime: string;
}

export default function Bookmarks() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBookmarks = async () => {
    setLoading(true);
    try {
      const res = await request.get('/interview/report/bookmark/list');
      if (Array.isArray(res)) {
        setBookmarks(res);
      } else {
        setBookmarks([]);
      }
    } catch (error) {
      console.error('Failed to load bookmarks', error);
      toast.error('获取收藏夹失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookmarks();
  }, []);

  const handleUnbookmark = async (questionReportId: number) => {
    try {
      await request.post(`/interview/report/bookmark/${questionReportId}`);
      toast.success('已取消收藏');
      setBookmarks((prev) => prev.filter((b) => b.questionReportId !== questionReportId));
    } catch (error) {
      console.error('Failed to unbookmark', error);
      toast.error('操作失败');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-8rem)]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-gray-500">正在加载收藏夹...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-lg shadow-sm border">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-primary" />
            收藏夹
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            回顾你收藏的题目，查漏补缺
          </p>
        </div>
        <div className="text-sm font-medium text-gray-500 bg-gray-50 px-4 py-2 rounded-full border">
          共收录 {bookmarks.length} 道题目
        </div>
      </div>

      {bookmarks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
              <BookOpen className="w-8 h-8 text-gray-300" />
            </div>
            <p className="text-gray-500 mb-2">你的收藏夹空空如也</p>
            <p className="text-sm text-gray-400">在面试报告中点击星星图标可以收藏题目</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {bookmarks.map((bookmark) => (
            <Card key={bookmark.bookmarkId} className="hover:shadow-md transition-shadow">
              <CardHeader className="bg-slate-50/50 border-b pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg leading-relaxed">{bookmark.questionText}</CardTitle>
                    <div className="flex items-center gap-3 mt-3 text-xs text-gray-500">
                      <span className="bg-white border px-2 py-1 rounded shadow-sm font-medium">
                        {bookmark.sessionTitle}
                      </span>
                      <span className="bg-white border px-2 py-1 rounded shadow-sm text-orange-600 font-medium">
                        得分: {bookmark.score}
                      </span>
                      <span>{new Date(bookmark.bookmarkTime).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-gray-400 hover:text-red-500 hover:bg-red-50 shrink-0"
                    onClick={() => handleUnbookmark(bookmark.questionReportId)}
                    title="取消收藏"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1">我的回答：</p>
                  <p className="text-gray-800 text-sm whitespace-pre-wrap bg-gray-50 p-3 rounded border border-gray-100">
                    {bookmark.userAnswer || '未回答'}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1 flex items-center gap-1">
                    AI 评价：
                  </p>
                  <p className="text-sm text-gray-600 italic whitespace-pre-wrap bg-blue-50/50 p-3 rounded border border-blue-100">
                    {bookmark.comment}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
