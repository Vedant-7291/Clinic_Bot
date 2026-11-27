import { Document, Schema, model, models } from 'mongoose';

export type UserRole = 'doctor' | 'receptionist';

export interface IUser extends Document {
  username: string;
  displayName: string;
  role: UserRole;
  passwordHash: string;
  passwordSalt: string;
  sessionVersion: number;
}

const UserSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    displayName: { type: String, required: true, trim: true },
    role: { type: String, required: true, enum: ['doctor', 'receptionist'] },
    passwordHash: { type: String, required: true, select: false },
    passwordSalt: { type: String, required: true, select: false },
    sessionVersion: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

export default models.User || model<IUser>('User', UserSchema);
