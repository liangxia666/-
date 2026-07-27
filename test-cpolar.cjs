const http = require('http');
const req = http.request({
  hostname: '5489bcc.r38.cpolar.top',
  port: 80,
  path: '/user/register',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  }
}, res => {
  console.log('STATUS:', res.statusCode);
  console.log('HEADERS:', res.headers);
  res.on('data', d => process.stdout.write(d));
});
req.on('error', e => console.error(e));
req.write('{}');
req.end();
