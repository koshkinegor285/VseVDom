import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const cwd=path.join(root,'cms');
export const runtime=fs.existsSync(path.join(cwd,'node_modules/node-win-x64/bin/node.exe')) ? path.join(cwd,'node_modules/node-win-x64/bin/node.exe') : process.execPath;
export function launch(args,options={}) {return spawn(runtime,args,{cwd,stdio:'inherit',windowsHide:true,...options});}
async function run(args){const child=launch(args);process.once('SIGINT',()=>child.kill());process.once('SIGTERM',()=>child.kill());await new Promise((resolve,reject)=>{child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(new Error(`Команда CMS завершилась с кодом ${code}`)))});}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {
    const mode=process.argv[2]||'dev';
    if(mode==='setup'){await run(['scripts/setup.mjs']);await run(['node_modules/payload/bin.js','generate:importmap']);await run(['--import','tsx','scripts/seed.ts']);}
    else {
      if(!['dev','build','start'].includes(mode)) throw new Error('Неизвестный режим CMS');
      const args=[path.join(cwd,'node_modules/next/dist/bin/next'),mode];
      if(mode==='build'||mode==='dev') args.push('--webpack');
      if(mode!=='build') args.push('--hostname','127.0.0.1','--port','4196');
      await run(args);
    }
  }catch(error){console.error(error.message);process.exitCode=1;}
}
