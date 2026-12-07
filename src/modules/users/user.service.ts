import { User } from './user.model';
import { AppError, ErrorCodes } from '../../utils/apiResponse';
import type { UpdateProfileInput, AddressInput } from '../auth/auth.schema';
import { Types } from 'mongoose';

// ── Get my profile ────────────────────────────────────────────────────────────

export async function getProfile(userId: string) {
  const user = await User.findById(userId).select('-passwordHash -refreshTokenHash');
  if (!user) throw new AppError(ErrorCodes.NOT_FOUND, 'User not found', 404);
  return user;
}

// ── Update my profile ─────────────────────────────────────────────────────────

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: input },
    { new: true, runValidators: true },
  ).select('-passwordHash -refreshTokenHash');
  if (!user) throw new AppError(ErrorCodes.NOT_FOUND, 'User not found', 404);
  return user;
}

// ── Add address ───────────────────────────────────────────────────────────────

export async function addAddress(userId: string, input: AddressInput) {
  const user = await User.findById(userId);
  if (!user) throw new AppError(ErrorCodes.NOT_FOUND, 'User not found', 404);

  // If this address is default, unset others
  if (input.isDefault) {
    user.addresses.forEach((a) => { a.isDefault = false; });
  }

  user.addresses.push({
    _id: new Types.ObjectId(),
    ...input,
    country: input.country ?? 'India',
  });
  await user.save();
  return user.addresses;
}

// ── Update address ────────────────────────────────────────────────────────────

export async function updateAddress(
  userId: string,
  addressId: string,
  input: Partial<AddressInput>,
) {
  const user = await User.findById(userId);
  if (!user) throw new AppError(ErrorCodes.NOT_FOUND, 'User not found', 404);

  const address = user.addresses.id(addressId);
  if (!address) throw new AppError(ErrorCodes.NOT_FOUND, 'Address not found', 404);

  if (input.isDefault) {
    user.addresses.forEach((a) => { a.isDefault = false; });
  }

  Object.assign(address, input);
  await user.save();
  return user.addresses;
}

// ── Delete address ────────────────────────────────────────────────────────────

export async function deleteAddress(userId: string, addressId: string) {
  const user = await User.findById(userId);
  if (!user) throw new AppError(ErrorCodes.NOT_FOUND, 'User not found', 404);

  const address = user.addresses.id(addressId);
  if (!address) throw new AppError(ErrorCodes.NOT_FOUND, 'Address not found', 404);

  address.deleteOne();
  await user.save();
  return user.addresses;
}
