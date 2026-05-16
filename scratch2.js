const { S3Client, ListObjectsV2Command } = require('@aws-sdk/client-s3');
const dotenv = require('dotenv');

dotenv.config();

const s3Client = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT,
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

async function run() {
  try {
    const data = await s3Client.send(new ListObjectsV2Command({
      Bucket: process.env.R2_BUCKET_NAME,
      MaxKeys: 10
    }));
    console.log("Bucket Objects:");
    if (data.Contents) {
      data.Contents.forEach(c => console.log(c.Key, c.Size));
    } else {
      console.log("Bucket is empty");
    }
  } catch (err) {
    console.error("Error listing objects:", err);
  }
}

run();
