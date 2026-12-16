import { v2Store } from '../data/v2Store.js';

export function requireStationOwner2FA(_req, res, next) {
  if (!v2Store.stationOwnerAuth.twoFactorVerified) {
    return res.status(403).json({ error: 'Complete station owner 2FA setup before this operation.' });
  }
  next();
}
