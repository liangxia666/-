import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { baseURL } from '../api/request';
import request from '../api/request';
import { createSSE } from '../utils/sse';
import { useAuthStore } from '../store/auth';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Send, Mic, Square, Loader2, Activity } from 'lucide-react';
import { toast } from 'sonner';
import Markdown from 'react-markdown';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function InterviewChat() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { userInfo } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [sessionInfo, setSessionInfo] = useState<any>(null);
  const [isFinishDialogOpen, setIsFinishDialogOpen] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        // Fetch session info
        const listRes = await request.get('/interview/session/list');
        const session = listRes?.find((s: any) => s.id.toString() === id);
        if (session) setSessionInfo(session);

        // Fetch history
        const msgRes = await request.get(`/chat/message/list/${id}`);
        if (msgRes && msgRes.length > 0) {
          setMessages(msgRes.map((m: any) => ({
            id: m.id.toString(),
            role: m.role,
            content: m.content
          })));
        } else {
          setMessages([{
            id: 'welcome',
            role: 'assistant',
            content: '你好！我是你的AI面试官。准备好后，请输入“请开始面试”。'
          }]);
        }
      } catch (error) {
        console.error('Failed to load chat', error);
      }
    };
    init();
  }, [id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isSending) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input };
    const aiMsgId = (Date.now() + 1).toString();
    const aiMsg: Message = { id: aiMsgId, role: 'assistant', content: '' };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setInput('');
    setIsSending(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${baseURL}/interview/session/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': token } : {})
        },
        body: JSON.stringify({
          sessionId: id,
          userMessage: userMsg.content
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder('utf-8');

      if (!reader) {
        throw new Error('No reader available');
      }

      let done = false;
      let buffer = '';
      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          
          // Keep the last line in the buffer if it doesn't end with a newline
          buffer = lines.pop() || '';
          
          for (const line of lines) {
            if (line.trim() === '') continue;
            if (line.startsWith('data:')) {
              const data = line.slice(5).trim();
              if (data === '[DONE]') {
                setIsSending(false);
                break;
              }
              if (data) {
                setMessages((prev) => prev.map((msg) => 
                  msg.id === aiMsgId ? { ...msg, content: msg.content + data } : msg
                ));
              }
            }
          }
        }
      }
      setIsSending(false);
    } catch (error) {
      console.error('Send failed', error);
      setIsSending(false);
      toast.error('消息发送失败');
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const formData = new FormData();
        formData.append('audio', audioBlob, 'record.webm');

        try {
          toast.info('正在识别语音...');
          const res = await request.post('/audio/recognise', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
          if (res) {
            setInput((prev) => prev + (prev ? ' ' : '') + res);
          }
        } catch (error) {
          console.error('Audio recognition failed', error);
          toast.error('语音识别失败');
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => setRecordingTime((prev) => prev + 1), 1000);
    } catch (error) {
      console.error('Microphone access denied', error);
      toast.error('无法访问麦克风');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const handleFinish = async () => {
    setIsFinishing(true);
    try {
      toast.info('正在生成报告，请稍候...');
      await request.post(`/interview/session/finish/${id}`);
      const reportData = await request.post(`/interview/report/${id}`);
      toast.success('面试已结束');
      navigate(`/interview/report/${id}`, { state: { reportData } });
    } catch (error) {
      console.error('Finish failed', error);
      toast.error('结束面试失败');
      setIsFinishing(false);
      setIsFinishDialogOpen(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] bg-slate-50/50 rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center p-6 bg-white border-b border-slate-200">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
            <Activity className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{sessionInfo?.title || '模拟面试'}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-blue-50 text-blue-600 rounded-md border border-blue-100">
                {sessionInfo?.difficulty || '中级'}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-md border border-emerald-100">
                AI 面试官已就绪
              </span>
            </div>
          </div>
        </div>
        <Button variant="outline" className="text-red-500 border-red-100 hover:bg-red-50 hover:text-red-600 rounded-xl" onClick={() => setIsFinishDialogOpen(true)}>结束面试</Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-thin scrollbar-thumb-slate-200">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex max-w-[85%] gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <Avatar className={`w-10 h-10 shrink-0 shadow-sm border-2 ${msg.role === 'user' ? 'border-white' : 'border-primary/20'}`}>
                {msg.role === 'user' ? (
                  <>
                    <AvatarImage src={userInfo?.avatar || ''} />
                    <AvatarFallback className="bg-slate-100 text-slate-600">{userInfo?.nickname?.charAt(0) || 'U'}</AvatarFallback>
                  </>
                ) : (
                  <AvatarFallback className="bg-primary text-white font-bold">AI</AvatarFallback>
                )}
              </Avatar>
              <div className={`relative px-5 py-4 rounded-2xl shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-primary text-white rounded-tr-none' 
                  : 'bg-white text-slate-900 rounded-tl-none border border-slate-100'
              }`}>
                {msg.content ? (
                  <div className={`prose prose-sm max-w-none ${msg.role === 'user' ? 'prose-invert' : 'text-slate-700'}`}>
                    <Markdown>{msg.content}</Markdown>
                  </div>
                ) : (
                  <div className="flex space-x-1.5 items-center h-6">
                    <div className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-bounce" />
                    <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce [animation-delay:0.2s]" />
                    <div className="w-1.5 h-1.5 bg-primary/80 rounded-full animate-bounce [animation-delay:0.4s]" />
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-6 bg-white border-t border-slate-200">
        <div className="max-w-4xl mx-auto flex items-end gap-3">
          <Button
            variant={isRecording ? 'destructive' : 'outline'}
            size="icon"
            className={`shrink-0 h-12 w-12 rounded-xl transition-all duration-300 ${isRecording ? 'animate-pulse scale-110 shadow-lg shadow-red-200' : 'border-slate-200'}`}
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isSending}
          >
            {isRecording ? <Square className="h-5 w-5 fill-current" /> : <Mic className="h-5 w-5" />}
          </Button>
          
          <div className="flex-1 relative group">
            {isRecording ? (
              <div className="h-12 flex items-center justify-center bg-red-50 text-red-600 rounded-xl border border-red-100 font-mono font-bold">
                <span className="flex h-2 w-2 rounded-full bg-red-600 mr-3 animate-ping" />
                RECORDING... {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
              </div>
            ) : (
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                placeholder="输入你的回答，或使用语音输入..."
                disabled={isSending}
                className="h-12 px-6 rounded-xl border-slate-200 focus:ring-primary/20 focus:border-primary transition-all bg-slate-50/50 focus:bg-white"
              />
            )}
          </div>

          <Button
            onClick={handleSend}
            disabled={!input.trim() || isSending || isRecording}
            className="flex-shrink-0 h-10 w-10 rounded-full"
            size="icon"
          >
            {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <Dialog open={isFinishDialogOpen} onOpenChange={setIsFinishDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>结束面试</DialogTitle>
            <DialogDescription>
              面试结束后将生成完整报告，确认结束？
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFinishDialogOpen(false)} disabled={isFinishing}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleFinish} disabled={isFinishing}>
              {isFinishing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              确认结束
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
