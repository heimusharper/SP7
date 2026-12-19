// SPDX-License-Identifier: AGPL-3.0-only
// Build the standalone offline file using only Node.js standard modules.
const fs = require('node:fs');
const path = require('node:path');
const read = (file, encoding = 'utf8') => fs.readFileSync(path.join(__dirname, file), encoding);
const shell = read('src/shell.html').replace('__STATION_PNG__', read('station.png', 'base64'));
const modules = ['engine', 'logic', 'analog', 'power', 'board', 'scope', 'game', 'campaign', 'boot'];
const scripts = modules.map(name => read('src/' + name + '.js')).join('');
const html = shell + scripts + '</script><!--\n' + read('COPYING') + '--></html>\n';
fs.writeFileSync(path.join(__dirname, 'polus-7.html'), html);
