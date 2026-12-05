var http = require('http');
var fs = require('fs');
var path = require('path');

var hostname = 'localhost';
var port = 3000;

var server = http.createServer(function (req, res) {
    console.log('Request for ' + req.url + ' by method ' + req.method);

    var fileUrl;
    if (req.method == 'GET') {

        if (req.url == '/')
            fileUrl = '/index.html';
        else
            fileUrl = req.url;

        var filePath = path.resolve('./public' + fileUrl);
        var fileExt = path.extname(filePath);
        var contentType;

        if (fileExt == '.html')
            contentType = 'text/html';
        else if (fileExt == '.css')
            contentType = 'text/css';
        else if (fileExt == '.js')
            contentType = 'application/javascript';
        else if (fileExt == '.png')
            contentType = 'image/png';
        else if (fileExt == '.PNG')
            contentType = 'image/PNG';
        else if (fileExt == '.jpg' || fileExt == '.jpeg')
            contentType = 'image/jpeg';
        else {
            res.writeHead(404);
            res.end('Unsupported file type');
            return;
        }

        fs.exists(filePath, function (exists) {

            if (!exists) {
                res.writeHead(404, { 'Content-Type': contentType });
                res.end('<html><body><h1>Error 404: ' + fileUrl + ' not found</h1></body></html>');
                return;
            }

            res.writeHead(200, { 'Content-Type': contentType });
            fs.createReadStream(filePath).pipe(res);

            console.log("OK 200");

        });

    }
    else if (req.method == 'POST') {

        if (req.url == '/SysON') {
            console.log("System ON");
            res.writeHead(204);
            res.end();
        }

        if (req.url == '/SysOFF') {
            console.log("System OFF");
            res.writeHead(204);
            res.end();
        }

    }
    else {
        res.writeHead(404, { 'Content-Type': 'text/html' });
        res.end('<html><body><h1>Error 404: ' + req.method + ' not supported</h1></body></html>');
    }

});

server.listen(port, hostname, function () {
    console.log('Server running at http://' + hostname + ':' + port);
});