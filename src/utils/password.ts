import bcrypt from "bcrypt";

// 12 rounds is the current baseline: ~250ms per hash on typical hardware,
// slow enough to make brute-force expensive but fast enough not to be a DoS
// vector on legit login traffic.
const SALT_ROUNDS = 12;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export function comparePassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
