const http = require('http');
const fs = require('fs');
const path = require('path');

const files = {
    '/': ['index.html', 'text/html'],
    '/index.html': ['index.html', 'text/html'],
    '/about.html': ['about.html', 'text/html'],
    '/style.css': ['style.css', 'text/css'],
    '/app.js': ['app.js', 'application/javascript']
};

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost:3000');
    res.setHeader('Access-Control-Allow-Origin', '*');

    if (req.method === 'GET' && (url.pathname === '/api/recipes' ||
        url.pathname === '/api/recipes/search' || /^\/api\/recipes\/\d+$/.test(url.pathname))) {
        try {
            let api = 'https://dummyjson.com' + url.pathname.replace('/api', '') + url.search;
            const response = await fetch(api);
            if (response.status === 404) {
                res.writeHead(404, {'Content-Type': 'application/json'});
                return res.end(JSON.stringify({message: 'Recipe not found'}));
            }
            if (!response.ok) throw new Error('API error');
            const data = await response.json();
            res.writeHead(200, {'Content-Type': 'application/json'});
            res.end(JSON.stringify(data));
        } catch (error) {
            res.writeHead(500, {'Content-Type': 'application/json'});
            res.end(JSON.stringify({message: 'Could not fetch recipes. Try again.'}));
        }
    } else if (req.method === 'GET' && files[url.pathname]) {
        const file = files[url.pathname];
        fs.readFile(path.join(__dirname, file[0]), (error, data) => {
            if (error) {
                res.writeHead(500);
                return res.end('File error');
            }
            res.writeHead(200, {'Content-Type': file[1] + '; charset=utf-8'});
            res.end(data);
        });
    } else {
        res.writeHead(404, {'Content-Type': 'application/json'});
        res.end(JSON.stringify({message: 'Page not found'}));
    }
});

server.listen(3000, 'localhost', () => {
    console.log('Server running at http://localhost:3000');
});
