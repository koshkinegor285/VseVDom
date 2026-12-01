import fs from 'node:fs/promises'
import path from 'node:path'
import {randomBytes} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
await fs.mkdir(path.join(base,'data'),{recursive:true})
try {await fs.access(path.join(base,'.env'))}
catch {await fs.writeFile(path.join(base,'.env'),`PAYLOAD_SECRET=${randomBytes(48).toString('hex')}\n`,'utf8')}
try {await fs.access(path.join(base,'local-state.json'))}
catch {await fs.writeFile(path.join(base,'local-state.json'),JSON.stringify({email:'admin@vsevdom.local',password:randomBytes(24).toString('base64url')+'!aA9'},null,2)+'\n','utf8')}
console.log('Локальные настройки готовы. Данные входа: cms/local-state.json (пароль не выводится).')
