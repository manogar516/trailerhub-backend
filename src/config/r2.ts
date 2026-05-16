import { S3Client } from '@aws-sdk/client-s3';
import { NodeHttpHandler } from '@smithy/node-http-handler';
import https from 'https';
import { env } from './env';

const agent = new https.Agent({
  rejectUnauthorized: true,
  // Bypasses strict OpenSSL 3 / Undici ALPN bugs in Node 24 on Windows
  secureProtocol: 'TLS_client_method', 
});

export const s3Client = new S3Client({
  region: 'auto',
  endpoint: env.r2Endpoint,
  forcePathStyle: true,
  credentials: {
    accessKeyId: env.r2AccessKey,
    secretAccessKey: env.r2SecretKey,
  },
  requestHandler: new NodeHttpHandler({
    httpsAgent: agent,
  }),
});
