import {withPayload} from '@payloadcms/next/withPayload'
import {fileURLToPath} from 'node:url'
export default withPayload({
  outputFileTracingRoot: fileURLToPath(new URL('.', import.meta.url)),
  poweredByHeader: false,
  async headers() {return [{source:'/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]}]},
})
