import mongoose, { Document, Schema } from 'mongoose';

export interface ISessionTopic {
  title: string;
  description: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW' | 'CRUCIAL';
  assignedTo?: mongoose.Types.ObjectId;
  assignee?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'ALLOTED' | 'ASSIGNED';
  notes?: string;
}

export interface IStudySession extends Document {
  groupId: mongoose.Types.ObjectId;
  syllabusContext: string;
  topics: ISessionTopic[];
  createdBy: mongoose.Types.ObjectId;
  masteryProjection: number;
}

const topicSchema = new Schema<ISessionTopic>({
  title: { type: String, required: true },
  description: { type: String },
  priority: { type: String, enum: ['HIGH', 'MEDIUM', 'LOW', 'CRUCIAL'], default: 'MEDIUM' },
  assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
  assignee: { type: String },
  status: { type: String, enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'ALLOTED', 'ASSIGNED'], default: 'PENDING' },
  notes: { type: String, default: '' },
});

const sessionSchema = new Schema<IStudySession>(
  {
    groupId: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
    syllabusContext: { type: String },
    topics: [topicSchema],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    masteryProjection: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model<IStudySession>('StudySession', sessionSchema);
