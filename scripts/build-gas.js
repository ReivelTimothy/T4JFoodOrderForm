const fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'..');const core=require('../public/js/core');
const {items}=require('../data/menu.json');const roster=core.validateRoster(require('../config/participants.json'));
fs.writeFileSync(path.join(root,'backend/Catalog.gs'),'// Generated. Run npm run build:gas after editing roster/menu.\nvar MENU_ITEMS = '+JSON.stringify(items)+';\nvar PARTICIPANTS = '+JSON.stringify(roster)+';\n');
fs.writeFileSync(path.join(root,'backend/Core.gs'),fs.readFileSync(path.join(root,'public/js/core.js'),'utf8').replace(/\nif\(typeof module[^\n]+/,'\n'));
console.log('Generated backend/Catalog.gs and Core.gs: '+items.length+' menu, '+roster.length+' peserta.');
