const http = require('http');
http.createServer((req, res) => {
  console.log(req.method, req.url);
  console.log(req.headers);
  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', () => {
    console.log('Body:', body);
    res.end('OK');
  });
}).listen(4000);
