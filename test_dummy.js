const https = require('https');
https.get('https://dummyjson.com/products/category/groceries', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => console.log(data.substring(0, 200)));
}).on('error', console.error);
