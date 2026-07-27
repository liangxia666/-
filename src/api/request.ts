import axios, { AxiosRequestConfig } from 'axios';
import { toast } from 'sonner';

declare module 'axios' {
  export interface AxiosInstance {
    request<T = any, R = T, D = any>(config: AxiosRequestConfig<D>): Promise<R>;
    get<T = any, R = T, D = any>(url: string, config?: AxiosRequestConfig<D>): Promise<R>;
    delete<T = any, R = T, D = any>(url: string, config?: AxiosRequestConfig<D>): Promise<R>;
    head<T = any, R = T, D = any>(url: string, config?: AxiosRequestConfig<D>): Promise<R>;
    options<T = any, R = T, D = any>(url: string, config?: AxiosRequestConfig<D>): Promise<R>;
    post<T = any, R = T, D = any>(url: string, data?: D, config?: AxiosRequestConfig<D>): Promise<R>;
    put<T = any, R = T, D = any>(url: string, data?: D, config?: AxiosRequestConfig<D>): Promise<R>;
    patch<T = any, R = T, D = any>(url: string, data?: D, config?: AxiosRequestConfig<D>): Promise<R>;
  }
}

export const baseURL = '/api';

const request = axios.create({
  baseURL,
  timeout: 60000,
  headers: {
    'ngrok-skip-browser-warning': 'true'
  }
});

request.interceptors.request.use(
  (config) => {
    // 处理 ngrok 警告：同时在请求头中加入 ngrok-skip-browser-warning: true
    config.headers['ngrok-skip-browser-warning'] = 'true';

    // 免登录白名单，这些接口不需要（也不应该带可能失效的）token
    const noAuthWhiteList = [
      '/user/register',
      '/user/sms/login',
      '/user/password/login',
      '/user/code/send'
    ];

    const isWhiteList = noAuthWhiteList.some(path => config.url?.includes(path));

    // 非白名单接口才带上 token
    if (!isWhiteList) {
      // 每次发送请求前，从 localStorage 中读取名为 token 的值
      const token = localStorage.getItem('token');
      
      // 如果 token 存在，将其放入请求头的 Authorization 字段中
      if (token) {
        config.headers['Authorization'] = token;
      }
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

request.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res.code === 200 || res.code === 0) {
      return res.data; // 脱壳处理，直接返回 data
    } else if (res.code === 401) {
      localStorage.removeItem('token');
      toast.error('登录已过期，请重新登录');
      window.location.href = '/';
      return Promise.reject(new Error(res.msg || '登录已过期'));
    } else if (res.code === 403) {
      toast.error('无权限，仅管理员可操作');
      return Promise.reject(new Error(res.msg || '无权限'));
    } else {
      toast.error(res.msg || '请求失败');
      return Promise.reject(new Error(res.msg || 'Error'));
    }
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      toast.error('登录已过期，请重新登录');
      window.location.href = '/';
    } else if (error.response?.status === 403) {
      toast.error('无权限，仅管理员可操作');
    } else {
      toast.error(error.message || 'Network Error');
    }
    return Promise.reject(error);
  }
);

export default request;
