import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import request from '../api/request';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';

export default function InterviewStart() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<any[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string>(searchParams.get('resumeId') || '');
  const [difficulty, setDifficulty] = useState('中级');
  const [title, setTitle] = useState('');
  const [jobIntention, setJobIntention] = useState('Java后端开发实习生');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchResumes = async () => {
      try {
        const res = await request.get('/resume/list');
        const validResumes = (res || []).filter((r: any) => r.status === 3);
        setResumes(validResumes);
        if (!selectedResumeId && validResumes.length > 0) {
          setSelectedResumeId(validResumes[0].id.toString());
        }
      } catch (error) {
        console.error('Failed to fetch resumes', error);
      }
    };
    fetchResumes();
  }, []);

  const getDisplayName = (resume: any) => {
    let name = resume.name || resume.fileName || '未命名简历';
    if (name.includes('.')) {
      name = name.split('.').slice(0, -1).join('.');
    }
    return name;
  };

  useEffect(() => {
    const selected = resumes.find((r) => r.id.toString() === selectedResumeId);
    if (selected) {
      const resumeName = getDisplayName(selected);
      setTitle(`${resumeName} · ${difficulty}模拟`);
    }
  }, [selectedResumeId, difficulty, resumes]);

  const handleResumeChange = (val: string) => {
    setSelectedResumeId(val);
  };

  const handleStart = async () => {
    if (!selectedResumeId) {
      toast.error('请选择一份已完成分析的简历');
      return;
    }
    if (!title) {
      toast.error('请输入面试标题');
      return;
    }

    setLoading(true);
    try {
      const res = await request.post('/interview/session/start', {
        resumeId: selectedResumeId,
        difficulty,
        title,
        jobIntention,
      });
      if (res?.sessionId) {
        toast.success('面试已开始');
        navigate(`/interview/chat/${res.sessionId}`);
      } 
    } catch (error) {
      console.error('Failed to start interview', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center">配置你的面试</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="resume">选择简历</Label>
            <Select value={selectedResumeId} onValueChange={handleResumeChange}>
              <SelectTrigger>
                <SelectValue placeholder="请选择简历">
                  {selectedResumeId && resumes.find(r => r.id.toString() === selectedResumeId) 
                    ? getDisplayName(resumes.find(r => r.id.toString() === selectedResumeId))
                    : "请选择简历"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {resumes.map((resume) => (
                  <SelectItem key={resume.id} value={resume.id.toString()}>
                    {getDisplayName(resume)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {resumes.length === 0 && (
              <p className="text-sm text-red-500 mt-1">没有可用的简历，请先上传并完成AI分析。</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>面试难度</Label>
            <div className="grid grid-cols-3 gap-4">
              {['初级', '中级', '高级'].map((level) => (
                <div
                  key={level}
                  className={`cursor-pointer border rounded-md p-4 text-center transition-colors ${
                    difficulty === level ? 'border-primary bg-primary/5 text-primary' : 'hover:bg-gray-50'
                  }`}
                  onClick={() => setDifficulty(level)}
                >
                  <div className="font-medium">{level}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {level === '初级' && '基础概念为主'}
                    {level === '中级' && '概念 + 实践结合'}
                    {level === '高级' && '底层原理 + 系统设计'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">面试标题</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：Java后端开发模拟面试"
            />
          </div>

          <div className="space-y-2">
            <Label>求职意向</Label>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: '实习面试', value: 'Java后端开发实习生' },
                { label: '工作面试', value: 'Java后端开发工程师' }
              ].map((type) => (
                <div
                  key={type.value}
                  className={`cursor-pointer border rounded-md p-4 text-center transition-colors ${
                    jobIntention === type.value ? 'border-primary bg-primary/5 text-primary' : 'hover:bg-gray-50'
                  }`}
                  onClick={() => setJobIntention(type.value)}
                >
                  <div className="font-medium">{type.label}</div>
                  <div className="text-xs text-gray-500 mt-1">{type.value}</div>
                </div>
              ))}
            </div>
          </div>

          <Button className="w-full" size="lg" onClick={handleStart} disabled={loading || resumes.length === 0}>
            {loading ? '正在准备...' : '开始面试'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
