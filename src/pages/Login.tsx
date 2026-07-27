import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import request from '../api/request';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';
import { MessageSquare, Network, ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';
import logoImg from '../assets/images/ai_mic_logo_1784945685862.jpg';

// Slider Captcha Component
function SliderCaptcha({ onVerify, isVerified }: { onVerify: () => void, isVerified: boolean }) {
  const [sliderLeft, setSliderLeft] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  useEffect(() => {
    if (!isVerified) {
      setSliderLeft(0);
    }
  }, [isVerified]);

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    if (isVerified) return;
    isDragging.current = true;
  };

  const handleMouseMove = (e: MouseEvent | TouchEvent) => {
    if (!isDragging.current || isVerified || !containerRef.current || !sliderRef.current) return;
    
    let clientX = 0;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
    } else {
      clientX = e.clientX;
    }

    const containerRect = containerRef.current.getBoundingClientRect();
    const sliderRect = sliderRef.current.getBoundingClientRect();
    
    let newLeft = clientX - containerRect.left - sliderRect.width / 2;
    const maxLeft = containerRect.width - sliderRect.width;

    if (newLeft < 0) newLeft = 0;
    if (newLeft >= maxLeft) {
      newLeft = maxLeft;
      isDragging.current = false;
      onVerify();
    }

    setSliderLeft(newLeft);
  };

  const handleMouseUp = () => {
    if (!isDragging.current || isVerified) return;
    isDragging.current = false;
    setSliderLeft(0);
  };

  useEffect(() => {
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('touchmove', handleMouseMove);
    document.addEventListener('touchend', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchmove', handleMouseMove);
      document.removeEventListener('touchend', handleMouseUp);
    };
  }, [isVerified]);

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-10 bg-gray-100 border border-gray-200 rounded overflow-hidden select-none"
    >
      <div 
        className={`absolute top-0 left-0 h-full ${isVerified ? 'bg-green-500' : 'bg-blue-500'} transition-colors duration-300`}
        style={{ width: `${sliderLeft + 20}px` }}
      />
      <div className="absolute inset-0 flex items-center justify-center text-sm z-10 pointer-events-none">
        {isVerified ? <span className="text-white font-medium">验证通过</span> : <span className="text-gray-500">请按住滑块拖动到最右侧</span>}
      </div>
      <div
        ref={sliderRef}
        onMouseDown={handleMouseDown}
        onTouchStart={handleMouseDown}
        className={`absolute top-0 h-full w-10 bg-white border border-gray-300 shadow flex items-center justify-center cursor-pointer z-20 ${isVerified ? 'text-green-500' : 'text-gray-400'}`}
        style={{ left: `${sliderLeft}px`, transition: isDragging.current ? 'none' : 'left 0.3s' }}
      >
        {isVerified ? '✓' : '>>'}
      </div>
    </div>
  );
}

export default function Login() {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [activeTab, setActiveTab] = useState('sms');
  
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  
  const [countdown, setCountdown] = useState(0);
  const [isVerified, setIsVerified] = useState(false);
  
  const { setToken } = useAuthStore();
  const navigate = useNavigate();

  // Reset state when switching modes
  useEffect(() => {
    setPhone('');
    setCode('');
    setPassword('');
    setCountdown(0);
    setIsVerified(false);
  }, [isLoginMode, activeTab]);

  const validatePhone = () => {
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      toast.error('请输入正确的手机号');
      return false;
    }
    return true;
  };

  const validatePassword = () => {
    if (password.length < 6) {
      toast.error('密码长度至少为6位');
      return false;
    }
    return true;
  };

  const handleSendCode = async () => {
    if (!validatePhone()) return;
    if (!isVerified) {
      toast.error('请先完成滑块验证');
      return;
    }
    try {
      const res = await request.post('/user/code', null, { params: { phone } });
      toast.success('验证码获取成功：' + (res || '已发送'));
      setCountdown(60);
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error) {
      console.error('Failed to send code', error);
    }
  };

  const handleSmsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePhone()) return;
    if (!code) {
      toast.error('请输入验证码');
      return;
    }
    try {
      const res = await request.post('/user/code/login', { phone, code });
      if (res) {
        setToken(res as string);
        toast.success('登录成功');
        navigate('/home');
      } else {
        toast.error('登录失败，未获取到Token');
      }
    } catch (error: any) {
      console.error('SMS Login failed', error);
      toast.error(error?.response?.data?.message || error?.message || '登录失败，请检查验证码');
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePhone()) return;
    if (!validatePassword()) return;
    try {
      const res = await request.post('/user/password/login', { phone, password });
      if (res) {
        setToken(res as string);
        toast.success('登录成功');
        navigate('/home');
      } else {
        toast.error('登录失败，未获取到Token');
      }
    } catch (error: any) {
      console.error('Password Login failed', error);
      toast.error(error?.response?.data?.message || error?.message || '登录失败，请检查手机号或密码');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePhone()) return;
    if (!code) {
      toast.error('请输入验证码');
      return;
    }
    if (!validatePassword()) return;
    try {
      const res = await request.post('/user/register', { phone, password, code });
      let tokenValue = typeof res === 'string' ? res : null;
      
      if (!tokenValue) {
        // Automatically attempt to login if register doesn't return the token directly
        const loginRes = await request.post('/user/password/login', { phone, password });
        tokenValue = typeof loginRes === 'string' ? loginRes : null;
      }
      
      if (tokenValue) {
        setToken(tokenValue);
        toast.success('注册并登录成功');
        navigate('/home');
      } else {
        toast.success('注册成功，请登录');
        setIsLoginMode(true);
        setActiveTab('password');
        setCode('');
        setPassword('');
        setIsVerified(false);
      }
    } catch (error: any) {
      console.error('Register failed', error);
      toast.error(error?.response?.data?.message || error?.message || '注册失败，请稍后重试');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-50 via-gray-50 to-white py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-cyan-400/10 rounded-full blur-3xl pointer-events-none" />
      
      <div className="max-w-md w-full space-y-8 relative z-10">
        <Card className="shadow-xl border-0 rounded-2xl overflow-hidden">
          <CardHeader className="pb-6 pt-8 space-y-6">
            <div className="flex flex-col items-center justify-center space-y-3">
              <div className="flex items-center justify-center gap-3 cursor-pointer group" onClick={() => navigate('/')}>
                <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-md overflow-hidden group-hover:scale-110 transition-transform duration-300">
                  <img src={logoImg} alt="智面Rush Logo" className="w-full h-full object-cover" />
                </div>
                <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">智面Rush</h2>
              </div>
              <p className="text-sm text-gray-500">AI驱动的模拟面试平台</p>
            </div>
            <CardTitle className="text-xl font-medium text-center text-gray-800">
              {isLoginMode ? '欢迎使用' : '新用户注册'}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            {isLoginMode ? (
              <div className="w-full">
                {/* Custom Segmented Control / Underline Tabs */}
                <div className="flex relative border-b border-gray-200 mb-8">
                  <button
                    type="button"
                    onClick={() => setActiveTab('sms')}
                    className={`flex-1 pb-3 text-sm font-medium transition-colors relative ${activeTab === 'sms' ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    短信登录
                    {activeTab === 'sms' && (
                      <motion.div layoutId="activeTabIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('password')}
                    className={`flex-1 pb-3 text-sm font-medium transition-colors relative ${activeTab === 'password' ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    密码登录
                    {activeTab === 'password' && (
                      <motion.div layoutId="activeTabIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
                    )}
                  </button>
                </div>
                
                {activeTab === 'sms' ? (
                  <motion.form 
                    initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}
                    className="space-y-6" 
                    onSubmit={handleSmsLogin}
                  >
                    <div className="space-y-2">
                      <Label htmlFor="sms-phone" className="text-gray-600">手机号</Label>
                      <div className="flex relative items-center">
                        <div className="absolute left-3 flex items-center gap-1 text-gray-600 text-sm font-medium z-10 cursor-pointer hover:text-gray-900 transition-colors">
                          +86 <ChevronDown className="w-3 h-3" />
                        </div>
                        <Input
                          id="sms-phone"
                          type="tel"
                          required
                          placeholder="请输入11位手机号"
                          className="pl-16 bg-gray-50/50 focus:bg-white transition-colors h-11"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-gray-600">滑块验证</Label>
                      <SliderCaptcha onVerify={() => setIsVerified(true)} isVerified={isVerified} />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="sms-code" className="text-gray-600">验证码</Label>
                      <div className="flex space-x-3">
                        <Input
                          id="sms-code"
                          type="text"
                          required
                          placeholder="请输入验证码"
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                          className="bg-gray-50/50 focus:bg-white transition-colors h-11"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleSendCode}
                          disabled={countdown > 0 || !isVerified}
                          className="w-32 shrink-0 h-11"
                        >
                          {countdown > 0 ? `${countdown}s 后重试` : '获取验证码'}
                        </Button>
                      </div>
                    </div>

                    <Button type="submit" className="w-full mt-8 h-11 text-base bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg transition-all">
                      登录
                    </Button>
                  </motion.form>
                ) : (
                  <motion.form 
                    initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}
                    className="space-y-6" 
                    onSubmit={handlePasswordLogin}
                  >
                    <div className="space-y-2">
                      <Label htmlFor="pwd-phone" className="text-gray-600">手机号</Label>
                      <div className="flex relative items-center">
                        <div className="absolute left-3 flex items-center gap-1 text-gray-600 text-sm font-medium z-10 cursor-pointer hover:text-gray-900 transition-colors">
                          +86 <ChevronDown className="w-3 h-3" />
                        </div>
                        <Input
                          id="pwd-phone"
                          type="tel"
                          required
                          placeholder="请输入11位手机号"
                          className="pl-16 bg-gray-50/50 focus:bg-white transition-colors h-11"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="pwd-password" className="text-gray-600">密码</Label>
                      </div>
                      <Input
                        id="pwd-password"
                        type="password"
                        required
                        placeholder="请输入密码"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="bg-gray-50/50 focus:bg-white transition-colors h-11"
                      />
                    </div>

                    <Button type="submit" className="w-full mt-8 h-11 text-base bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg transition-all">
                      登录
                    </Button>
                  </motion.form>
                )}
              </div>
            ) : (
              <motion.form 
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.2 }}
                className="space-y-6" 
                onSubmit={handleRegister}
              >
                <div className="space-y-2">
                  <Label htmlFor="reg-phone" className="text-gray-600">手机号</Label>
                  <div className="flex relative items-center">
                    <div className="absolute left-3 flex items-center gap-1 text-gray-600 text-sm font-medium z-10 cursor-pointer hover:text-gray-900 transition-colors">
                      +86 <ChevronDown className="w-3 h-3" />
                    </div>
                    <Input
                      id="reg-phone"
                      type="tel"
                      required
                      placeholder="请输入11位手机号"
                      className="pl-16 bg-gray-50/50 focus:bg-white transition-colors h-11"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-gray-600">滑块验证</Label>
                  <SliderCaptcha onVerify={() => setIsVerified(true)} isVerified={isVerified} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-code" className="text-gray-600">验证码</Label>
                  <div className="flex space-x-3">
                    <Input
                      id="reg-code"
                      type="text"
                      required
                      placeholder="请输入验证码"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      className="bg-gray-50/50 focus:bg-white transition-colors h-11"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSendCode}
                      disabled={countdown > 0 || !isVerified}
                      className="w-32 shrink-0 h-11"
                    >
                      {countdown > 0 ? `${countdown}s 后重试` : '获取验证码'}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-password" className="text-gray-600">设置密码</Label>
                  <Input
                    id="reg-password"
                    type="password"
                    required
                    placeholder="至少6位字符"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-gray-50/50 focus:bg-white transition-colors h-11"
                  />
                </div>

                <Button type="submit" className="w-full mt-8 h-11 text-base bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg transition-all">
                  注册并登录
                </Button>
              </motion.form>
            )}

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setIsLoginMode(!isLoginMode)}
                className="text-sm text-gray-600 hover:text-blue-600 font-medium transition-colors"
              >
                {isLoginMode ? '还没有账号？立即注册' : '已有账号？去登录'}
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

