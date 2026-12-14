
const https = require('https');

https.get('https://api.ipify.org?format=json', (response) => {
  let data = '';

  response.on('data', (chunk) => {
    data += chunk;
  });

  response.on('end', () => {
    console.log('Hostinger outbound IP:', JSON.parse(data).ip);
  });

}).on('error', (error) => {
  console.error('Could not retrieve outbound IP:', error.message);
});
