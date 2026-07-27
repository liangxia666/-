import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { baseURL } from '../api/request';
import { AudioWebSocketRecorder } from "../utils/audioRecorder";
import request from '../api/request';
import { createSSE } from '../utils/sse';
import { useAuthStore } from '../store/auth';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Send, Mic, Square, Loader2, Activity, X } from 'lucide-react';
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
  const [interviewEnded, setInterviewEnded] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRecorderRef = useRef<AudioWebSocketRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [waveHeights, setWaveHeights] = useState([10, 20, 15, 30, 25, 18, 12, 8]);
  const waveIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isRecording) {
      waveIntervalRef.current = setInterval(() => {
        setWaveHeights(prev => prev.map(() => Math.floor(Math.random() * 25) + 8));
      }, 150);
    } else {
      if (waveIntervalRef.current) clearInterval(waveIntervalRef.current);
    }
    return () => {
      if (waveIntervalRef.current) clearInterval(waveIntervalRef.current);
    };
  }, [isRecording]);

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

    if (isRecording) {
      stopRecording();
    }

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
                setMessages((prev) => prev.map((msg) => {
                  if (msg.id === aiMsgId) {
                    let newContent = msg.content + data;
                    if (newContent.includes('[INTERVIEW_END]')) {
                      newContent = newContent.replace('[INTERVIEW_END]', '');
                      setInterviewEnded(true);
                    }
                    return { ...msg, content: newContent };
                  }
                  return msg;
                }));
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
      const token = localStorage.getItem('token') || '';
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}${baseURL}/ws/audio`;

      const recorder = new AudioWebSocketRecorder({
        wsUrl,
        token,
        onTextReceived: (text) => {
          setInput((prev) => prev + text);
        },
        onError: (err) => {
          console.error('Audio recognition failed', err);
          toast.error('语音识别异常');
          stopRecording();
        },
        onClose: () => {
          stopRecording();
        }
      });

      await recorder.start();
      audioRecorderRef.current = recorder;

      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => setRecordingTime((prev) => prev + 1), 1000);
    } catch (error) {
      console.error('Recording start failed', error);
      toast.error('录音启动失败');
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (audioRecorderRef.current) {
      const recorder = audioRecorderRef.current;
      audioRecorderRef.current = null;
      recorder.stop();
    }
    setIsRecording(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleFinish = async () => {
    setIsFinishing(true);
    try {
      toast.info('正在生成报告，请稍候...');
      await request.post(`/interview/session/finish/${id}`);
      const reportData = await request.post(`/interview/report/${id}`);
      toast.success('面试已结束');
      navigate(`/interview/report/${id}`, { state: { reportData, sessionInfo } });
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
        <div className="max-w-4xl mx-auto">
          {interviewEnded ? (
            <Button
              className="w-full h-12 text-base font-medium rounded-xl shadow-sm hover:shadow"
              size="lg"
              onClick={handleFinish}
              disabled={isFinishing}
            >
              {isFinishing ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
              {isFinishing ? '正在为您生成面试报告...' : '生成报告'}
            </Button>
          ) : (
            <div className="flex items-center gap-3">
              <Button
                variant={isRecording ? 'destructive' : 'outline'}
                size="icon"
                className={`shrink-0 h-12 w-12 rounded-xl transition-all duration-300 ${isRecording ? 'animate-pulse scale-110 shadow-lg shadow-red-200' : 'border-slate-200 hover:bg-slate-50 hover:text-primary'}`}
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isSending}
              >
                {isRecording ? <Square className="h-5 w-5 fill-current" /> : <Mic className="h-5 w-5" />}
              </Button>
              
              <div className="flex-1 relative group">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                  placeholder={isRecording ? "正在倾听... (说完可点击右侧发送，或红块停止)" : "输入你的回答，或使用语音输入..."}
                  disabled={isSending}
                  className={`h-12 px-6 rounded-xl border-slate-200 focus:ring-primary/20 focus:border-primary transition-all bg-slate-50/50 ${isRecording ? 'pr-20 focus:bg-slate-50/50 text-slate-800' : input ? 'pr-12 focus:bg-white' : 'focus:bg-white'}`}
                />
                {isRecording && (
                  <div className="absolute right-4 top-0 h-full flex items-center gap-1">
                    {waveHeights.slice(0, 5).map((h, i) => (
                      <div key={i} className="w-1 bg-red-400 rounded-full transition-all duration-150 ease-out" style={{ height: `${Math.max(4, h/2)}px` }} />
                    ))}
                  </div>
                )}
                {!isRecording && input && (
                  <button
                    onClick={() => setInput('')}
                    className="absolute right-4 top-0 h-full flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isSending}
                className="flex-shrink-0 h-10 w-10 rounded-full"
                size="icon"
              >
                {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
          )}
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
