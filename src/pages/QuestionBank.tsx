import React, { useState, useRef } from 'react';
import { useAuthStore } from '../store/auth';
import { Navigate } from 'react-router-dom';
import { UploadCloud, FileSpreadsheet, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import request from '../api/request';

export default function QuestionBank() {
  const { userInfo } = useAuthStore();
  const [isDragging, setIsDragging] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (userInfo && Number(userInfo.role) !== 1) {
    return <Navigate to="/home" replace />;
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      setSelectedFile(file);
    } else {
      toast.error('请上传 Excel 格式的文件');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      toast.error('请先选择文件');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);

    setIsImporting(true);
    try {
      // Using /question/report as requested by the user
      await request.post('/question/report', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('导入成功，正在后台生成向量索引，请等待约1分钟');
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Import failed', error);
      toast.error('导入失败');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">题库管理</h1>
        <p className="mt-2 text-sm text-gray-600">
          上传包含面试题目的 Excel 文件，系统将自动解析并生成向量索引。
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        <div
          className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors ${
            isDragging
              ? 'border-primary bg-primary/5'
              : selectedFile
              ? 'border-green-500 bg-green-50'
              : 'border-gray-300 hover:border-primary hover:bg-gray-50'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !selectedFile && fileInputRef.current?.click()}
        >
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".xlsx, .xls"
            onChange={handleFileChange}
          />
          
          {selectedFile ? (
            <div className="flex flex-col items-center justify-center space-y-4">
              <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center">
                <FileSpreadsheet className="h-8 w-8 text-green-600" />
              </div>
              <div>
                <p className="text-lg font-medium text-gray-900">{selectedFile.name}</p>
                <p className="text-sm text-gray-500">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <div className="flex space-x-4 mt-4">
                <Button 
                  variant="outline" 
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  disabled={isImporting}
                >
                  重新选择
                </Button>
                <Button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleImport();
                  }} 
                  disabled={isImporting}
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      导入中...
                    </>
                  ) : (
                    '确认导入题库'
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center space-y-4 cursor-pointer">
              <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center">
                <UploadCloud className="h-8 w-8 text-gray-500" />
              </div>
              <div>
                <p className="text-lg font-medium text-gray-900">
                  点击或拖拽 Excel 文件到此处
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  支持 .xlsx, .xls 格式
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
