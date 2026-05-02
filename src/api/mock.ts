import MockAdapter from 'axios-mock-adapter';
import request from './request';

const mock = new MockAdapter(request, { delayResponse: 500 });

// Mock /user/code
mock.onPost(/\/user\/code.*/).reply(200, {
  code: 0,
  msg: 'Success',
  data: null
});

// Mock /user/login
mock.onPost(/\/user\/login/).reply(200, {
  code: 0,
  msg: 'Success',
  data: {
    token: 'mock-jwt-token-12345'
  }
});

// Mock /user/me
mock.onGet(/\/user\/me/).reply(200, {
  code: 0,
  msg: 'Success',
  data: {
    id: 1,
    nickname: '凉夏',
    phone: '13800138000',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    role: 1
  }
});

// Mock /user/logout
mock.onPost(/\/user\/logout/).reply(200, {
  code: 0,
  msg: 'Success',
  data: null
});

// Mock /user/update
mock.onPut(/\/user\/update/).reply(200, {
  code: 0,
  msg: 'Success',
  data: null
});

// Mock /user/avatar
mock.onPost(/\/user\/avatar/).reply(200, {
  code: 0,
  msg: 'Success',
  data: {
    url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=NewAvatar'
  }
});

// Mock /interview/session/stats
mock.onGet(/\/interview\/session\/stats/).reply(200, {
  code: 0,
  msg: 'Success',
  data: {
    totalInterviews: 12,
    avgScore: 85,
    totalDuration: 120
  }
});

// Mock /interview/session/list
mock.onGet(/\/interview\/session\/list/).reply(200, {
  code: 0,
  msg: 'Success',
  data: [
    {
      id: 1,
      title: 'Frontend Developer Interview',
      status: 'completed',
      score: 88,
      createdAt: new Date().toISOString()
    },
    {
      id: 2,
      title: 'React Engineer Interview',
      status: 'pending',
      score: null,
      createdAt: new Date().toISOString()
    }
  ]
});

// Mock /interview/session/start
mock.onPost(/\/interview\/session\/start/).reply(200, {
  code: 0,
  msg: 'Success',
  data: {
    sessionId: 3
  }
});

// Mock /interview/session/finish
mock.onPost(/\/interview\/session\/finish.*/).reply(200, {
  code: 0,
  msg: 'Success',
  data: null
});

// Mock /interview/session/:id (delete)
mock.onDelete(/\/interview\/session\/\d+/).reply(200, {
  code: 0,
  msg: 'Success',
  data: null
});

// Mock /interview/report/:id
mock.onPost(/\/interview\/report\/\d+/).reply(200, {
  code: 0,
  msg: 'Success',
  data: {
    score: 90,
    feedback: 'Great performance overall. Good understanding of React concepts.'
  }
});

// Mock /chat/message/list
mock.onGet(/\/chat\/message\/list.*/).reply(200, {
  code: 0,
  msg: 'Success',
  data: [
    {
      id: 1,
      role: 'assistant',
      content: 'Hello! I am your AI interviewer. Are you ready to start?',
      createdAt: new Date().toISOString()
    }
  ]
});

// Mock /audio/recognise
mock.onPost(/\/audio\/recognise/).reply(200, {
  code: 0,
  msg: 'Success',
  data: {
    text: 'This is a mocked audio recognition text.'
  }
});

// Mock /resume/list
mock.onGet(/\/resume\/list/).reply(200, {
  code: 0,
  msg: 'Success',
  data: [
    {
      id: 1,
      name: 'Frontend_Resume_v1.pdf',
      status: 'analyzed',
      createdAt: new Date().toISOString()
    }
  ]
});

// Mock /resume/status/:id
mock.onGet(/\/resume\/status\/\d+/).reply(200, {
  code: 0,
  msg: 'Success',
  data: {
    status: 'analyzed'
  }
});

// Mock /resume/detail/:id
mock.onGet(/\/resume\/detail\/\d+/).reply(200, {
  code: 0,
  msg: 'Success',
  data: {
    id: 1,
    name: 'Frontend_Resume_v1.pdf',
    content: 'Experienced frontend developer with 5 years of experience in React and TypeScript.',
    skills: ['React', 'TypeScript', 'Tailwind CSS'],
    experience: '5 years'
  }
});

// Mock /resume/upload
mock.onPost(/\/resume\/upload/).reply(200, {
  code: 0,
  msg: 'Success',
  data: {
    id: 2,
    name: 'New_Resume.pdf',
    status: 'pending'
  }
});

// Mock /resume/:id (delete)
mock.onDelete(/\/resume\/\d+/).reply(200, {
  code: 0,
  msg: 'Success',
  data: null
});

export default mock;
