import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcrypt';

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  discordId?: string;
  avatar?: string;
  role: 'student' | 'mentor' | 'admin';
  velocity: number;
  matchScore: number;
  masteryData: { subject: string; A: number; fullMark: number }[];
  velocityData: { day: string; value: number }[];
  matchPassword(enteredPassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, index: true },
    email: { type: String, required: true, unique: true },
    password: { type: String },
    discordId: { type: String },
    avatar: { type: String },
    role: { type: String, enum: ['student', 'mentor', 'admin'], default: 'student' },
    velocity: { type: Number, default: 0 },
    matchScore: { type: Number, default: 100 },
    masteryData: { 
      type: [{ subject: String, A: Number, fullMark: Number }], 
      default: [
        { subject: 'Organic Synthesis', A: 45, fullMark: 100 },
        { subject: 'Cellular Biology', A: 60, fullMark: 100 },
        { subject: 'Microeconomics', A: 50, fullMark: 100 },
      ]
    },
    velocityData: {
      type: [{ day: String, value: Number }],
      default: [
        { day: 'M', value: 20 },
        { day: 'T', value: 30 },
        { day: 'W', value: 45 },
        { day: 'T', value: 50 },
        { day: 'F', value: 60 },
      ]
    }
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    next();
  }
  if (this.password) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
});

userSchema.methods.matchPassword = async function (enteredPassword: string) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model<IUser>('User', userSchema);
