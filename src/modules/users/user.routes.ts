import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { updateProfileSchema, addressSchema, updateAddressSchema } from '../auth/auth.schema';
import { getMe, updateMe, addAddress, updateAddress, deleteAddress } from './user.controller';

const router = Router();

// All user routes require authentication
router.use(requireAuth);

router.get('/me', getMe);
router.patch('/me', validate(updateProfileSchema), updateMe);
router.post('/me/addresses', validate(addressSchema), addAddress);
router.patch('/me/addresses/:id', validate(updateAddressSchema), updateAddress);
router.delete('/me/addresses/:id', deleteAddress);

export default router;
