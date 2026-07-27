import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Landing from './pages/Landing';
import Home from './pages/Home';
import Resume from './pages/Resume';
import ResumeAnalyze from './pages/ResumeAnalyze';
import InterviewStart from './pages/InterviewStart';
import InterviewChat from './pages/InterviewChat';
import InterviewReport from './pages/InterviewReport';
import InterviewHistory from './pages/InterviewHistory';
import Bookmarks from './pages/Bookmarks';
import Profile from './pages/Profile';
import QuestionBank from './pages/QuestionBank';
import { Toaster } from './components/ui/sonner';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        
        <Route element={<Layout />}>
          <Route path="/home" element={<Home />} />
          <Route path="/resume" element={<Resume />} />
          <Route path="/resume/analyze/:id" element={<ResumeAnalyze />} />
          <Route path="/interview/start" element={<InterviewStart />} />
          <Route path="/interview/chat/:id" element={<InterviewChat />} />
          <Route path="/interview/report/:id" element={<InterviewReport />} />
          <Route path="/interview/history" element={<InterviewHistory />} />
          <Route path="/bookmarks" element={<Bookmarks />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/question-bank" element={<QuestionBank />} />
        </Route>
      </Routes>
      <Toaster position="top-center" />
    </BrowserRouter>
  );
}
