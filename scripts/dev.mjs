import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launch} from './cms.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const mode=fs.existsSync(path.join(root,'cms/.next/BUILD_ID'))?'start':'dev';
const cmsArgs=[path.join(root,'cms/node_modules/next/dist/bin/next'),mode,...(mode==='dev'?['--webpack']:[]),'--hostname','127.0.0.1','--port','4196'];
const children=[launch([path.join(root,'scripts/serve.mjs')],{cwd:root}),launch(cmsArgs)];
let stopping=false;
function stop(){if(stopping)return;stopping=true;for(const child of children)child.kill();}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
for(const child of children){child.on('error',error=>{console.error(error.message);stop();process.exitCode=1;});child.on('exit',code=>{if(!stopping){process.exitCode=code||0;stop();}});}
