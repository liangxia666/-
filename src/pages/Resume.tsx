import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import request from '../api/request';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter, DialogClose } from '../components/ui/dialog';
import { FileText, Upload, Trash2, Eye, Play, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function Resume() {
  const [resumes, setResumes] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const navigate = useNavigate();

  const fetchResumes = async () => {
    try {
      const res = await request.get('/resume/list');
      setResumes(res || []);
    } catch (error) {
      console.error('Failed to fetch resumes', error);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  useEffect(() => {
    let intervalId: NodeJS.Timeout;
    // If there are any resumes in 'pending parse' (0) or 'AI analyzing' (2) state, poll the list
    const needsPolling = resumes.some(r => r.status === 0 || r.status === 2);
    
    if (needsPolling) {
      intervalId = setInterval(() => {
        fetchResumes();
      }, 3000);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [resumes]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        toast.error('仅支持 PDF 格式简历');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        toast.error('仅支持 PDF 格式简历');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append('file', selectedFile);

    setIsUploading(true);
    try {
      await request.post('/resume/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('上传成功，正在解析中...');
      setOpen(false);
      setSelectedFile(null);
      fetchResumes();
    } catch (error) {
      console.error('Upload failed', error);
    } finally {
      setIsUploading(false);
    }
  };

  const confirmDelete = async (id: string) => {
    setIsDeleting(true);
    try {
      await request.delete(`/resume/${id}`);
      toast.success('删除成功');
      fetchResumes();
    } catch (error) {
      console.error('Delete failed', error);
      toast.error('删除失败');
    } finally {
      setIsDeleting(false);
    }
  };

  const getStatusBadge = (status: number) => {
    switch (status) {
      case 0: return <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">待解析</span>;
      case 1: return <span className="px-2 py-1 bg-blue-100 text-blue-600 rounded-full text-xs">解析成功</span>;
      case 2: return <span className="px-2 py-1 bg-orange-100 text-orange-600 rounded-full text-xs">AI分析中</span>;
      case 3: return <span className="px-2 py-1 bg-green-100 text-green-600 rounded-full text-xs">分析完成</span>;
      case -1: return <span className="px-2 py-1 bg-red-100 text-red-600 rounded-full text-xs">解析失败</span>;
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">我的简历</h1>
        <Dialog open={open} onOpenChange={(val) => {
          setOpen(val);
          if (!val) setSelectedFile(null);
        }}>
          <DialogTrigger render={
            <Button>
              <Upload className="mr-2 h-4 w-4" /> 上传新简历
            </Button>
          } />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>上传简历</DialogTitle>
            </DialogHeader>
            <div 
              className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg transition-colors ${isDragging ? 'border-primary bg-primary/5' : 'border-gray-300 bg-gray-50'}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <Upload className={`h-12 w-12 mb-4 ${isDragging ? 'text-primary' : 'text-gray-400'}`} />
              
              {!selectedFile ? (
                <>
                  <p className="text-sm text-gray-600 mb-4">点击或拖拽文件到此处</p>
                  <p className="text-xs text-gray-400 mb-4">仅支持 PDF 格式，大小不超过 10MB</p>
                  <div className="relative">
                    <Button variant="outline">选择文件</Button>
                    <input
                      type="file"
                      accept=".pdf"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={handleFileChange}
                    />
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center w-full">
                  <div className="flex items-center space-x-2 bg-white p-3 rounded-md border w-full mb-4">
                    <FileText className="h-8 w-8 text-blue-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{selectedFile.name}</p>
                      <p className="text-xs text-gray-500">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedFile(null)} className="text-gray-500 hover:text-red-500">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <Button onClick={handleUpload} disabled={isUploading} className="w-full">
                    {isUploading ? '上传中...' : '开始上传'}
                  </Button>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {resumes.map((resume) => (
          <Card key={resume.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <div className="flex items-center space-x-2">
                <FileText className="h-5 w-5 text-blue-500" />
                <CardTitle className="text-base font-medium truncate max-w-[200px]" title={resume.name}>
                  {resume.name || '未命名简历'}
                </CardTitle>
              </div>
              {getStatusBadge(resume.status)}
            </CardHeader>
            <CardContent>
              <div className="text-sm text-gray-500 mb-4">
                上传时间：{new Date(resume.createTime).toLocaleDateString()}
              </div>
              <div className="flex justify-between items-center">
                <div className="flex space-x-2">
                  {resume.status === 1 && (
                    <Button size="sm" variant="outline" onClick={() => navigate(`/resume/analyze/${resume.id}`)}>
                      <Play className="mr-1 h-4 w-4" /> 开始AI分析
                    </Button>
                  )}
                  {resume.status === 2 && (
                    <Button size="sm" variant="outline" onClick={() => navigate(`/resume/analyze/${resume.id}`)}>
                      <Eye className="mr-1 h-4 w-4" /> 查看分析
                    </Button>
                  )}
                  {resume.status === 3 && (
                    <Button size="sm" variant="outline" onClick={() => navigate(`/resume/analyze/${resume.id}`)}>
                      <Eye className="mr-1 h-4 w-4" /> 查看报告
                    </Button>
                  )}
                  {resume.status === -1 && (
                    <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
                      重新解析
                    </Button>
                  )}
                </div>
                <Dialog>
                  <DialogTrigger render={<Button size="sm" variant="ghost" className="text-red-500 hover:text-red-700" />}>
                    <Trash2 className="h-4 w-4" />
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>删除简历</DialogTitle>
                      <DialogDescription>
                        确定要删除这份简历吗？此操作无法撤销。
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <DialogClose render={<Button variant="outline" disabled={isDeleting} />}>
                        取消
                      </DialogClose>
                      <DialogClose render={<Button variant="destructive" onClick={() => confirmDelete(resume.id)} disabled={isDeleting} />}>
                        {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        确认删除
                      </DialogClose>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        ))}
        {resumes.length === 0 && (
          <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-lg border border-dashed">
            还没有上传简历，快去上传第一份简历吧
          </div>
        )}
      </div>
    </div>
  );
}
