// SPDX-License-Identifier: AGPL-3.0-only
// Build the standalone offline file using only Node.js standard modules.
const fs = require('node:fs');
const path = require('node:path');
const read = (file, encoding = 'utf8') => fs.readFileSync(path.join(__dirname, file), encoding);
let shell = read('src/shell.html').replace('__STATION_PNG__', read('station.png', 'base64'));
for (const name of ['arrival','archive','repair']) {
  shell = shell.replace('__'+name.toUpperCase()+'__', 'data:image/png;base64,'+read('art/'+name+'.png','base64'));
}
const modules = ['engine', 'logic', 'analog', 'power', 'board', 'scope', 'game', 'campaign', 'intro', 'roster', 'deck', 'spice', 'feedback', 'pair', 'training', 'measure', 'sheets', 'gallery', 'boot'];
const sheets = Array.from({length:6},(_,i)=>JSON.parse(read('jobs/'+String(i+9).padStart(2,'0')+'.json')));
const scripts = 'const sheets='+JSON.stringify(sheets).replaceAll('<','\\u003c')+';\n'+modules.map(name => read('src/' + name + '.js')).join('');
const html = shell + scripts + '</script><!--\n' + read('COPYING') + '--></html>\n';
fs.writeFileSync(path.join(__dirname, 'polus-7.html'), html);
