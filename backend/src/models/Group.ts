import mongoose, { Document, Schema } from 'mongoose';

export interface IGroup extends Document {
  name: string;
  description: string;
  tags: string[];
  members: mongoose.Types.ObjectId[];
  admins: mongoose.Types.ObjectId[];
  createdBy: mongoose.Types.ObjectId;
  meetLink?: string;
}

const groupSchema = new Schema<IGroup>(
  {
    name: { type: String, required: true, index: true },
    description: { type: String, required: true },
    tags: [{ type: String, index: true }],
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    admins: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    meetLink: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model<IGroup>('Group', groupSchema);
