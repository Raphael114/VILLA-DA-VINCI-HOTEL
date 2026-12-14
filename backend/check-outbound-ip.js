
const https = require('https');

console.log('Checking Hostinger outbound IP...');

https.get('https://api.ipify.org?format=json', (response) => {
    let data = '';

    response.on('data', (chunk) => {
        data += chunk;
    });

    response.on('end', () => {
        try {
            const result = JSON.parse(data);

            console.log('================================');
            console.log('HOSTINGER OUTBOUND IP ADDRESS:');
            console.log(result.ip);
            console.log('================================');
        } catch (error) {
            console.error('Could not parse IP response:', error);
        }
    });

}).on('error', (error) => {
    console.error('IP lookup failed:', error.message);
});
