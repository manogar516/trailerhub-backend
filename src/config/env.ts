import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: process.env.PORT || "5000",
  mongoUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  r2AccountId: process.env.R2_ACCOUNT_ID || "",
  r2AccessKey: process.env.R2_ACCESS_KEY_ID || "",
  r2SecretKey: process.env.R2_SECRET_ACCESS_KEY || "",
  r2BucketName: process.env.R2_BUCKET_NAME || "",
  r2Endpoint: process.env.R2_ENDPOINT || "",
  r2PublicUrl: process.env.R2_PUBLIC_URL || "https://pub-8503c8bacfef4846b1c6d9705dfa0d32.r2.dev"
};