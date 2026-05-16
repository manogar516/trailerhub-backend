import mongoose, { Document, Schema } from 'mongoose';

export interface IVideo extends Document {
  title: string;
  description: string;
  thumbnailKey: string;
  videoKey: string;
  duration: number;
  tags: string[];
  views: number;
  isPublic: boolean;
  uploadedBy?: mongoose.Types.ObjectId;
  sourceVideoKey?: string;
  video360Key?: string;
  video480Key?: string;
  video720Key?: string;
  streamingManifestKey?: string;
  availableQualities?: string[];
  category?: string[];
  sourceVideoSizeBytes?: number;
  thumbnailSizeBytes?: number;
  mimeType?: string;
  originalFilename?: string;
  uploadStatus?: 'processing' | 'ready' | 'failed';
  visibility?: 'public' | 'private';
  createdAt: Date;
  updatedAt: Date;
}

const videoSchema = new Schema<IVideo>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    thumbnailKey: { type: String, required: true },
    videoKey: { type: String, required: true },
    duration: { type: Number, default: 0 },
    tags: [{ type: String }],
    views: { type: Number, default: 0 },
    isPublic: { type: Boolean, default: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    sourceVideoKey: { type: String },
    video360Key: { type: String },
    video480Key: { type: String },
    video720Key: { type: String },
    streamingManifestKey: { type: String },
    availableQualities: [{ type: String }],
    category: [{ type: String }],
    sourceVideoSizeBytes: { type: Number, default: 0 },
    thumbnailSizeBytes: { type: Number, default: 0 },
    mimeType: { type: String },
    originalFilename: { type: String },
    uploadStatus: { type: String, enum: ['processing', 'ready', 'failed'], default: 'ready' },
    visibility: { type: String, enum: ['public', 'private'], default: 'public' },
  },
  { timestamps: true }
);

export const Video = mongoose.model<IVideo>('Video', videoSchema);
