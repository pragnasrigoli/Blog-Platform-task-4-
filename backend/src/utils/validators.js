import mongoose from 'mongoose';
import { ApiError } from './ApiError.js';

export function assertValidId(id, label = 'resource') {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label} ID.`);
  }
}

export function assertOwner(doc, userId, label = 'resource') {
  const ownerId = doc.author?._id ? doc.author._id.toString() : doc.author.toString();
  if (ownerId !== userId.toString()) {
    throw new ApiError(403, `You are not authorized to modify this ${label}.`);
  }
}
