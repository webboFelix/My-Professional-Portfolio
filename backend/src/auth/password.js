import argon2 from "argon2";

export const passwordRequirements =
  "Passwords must contain between 12 and 1024 characters.";

export function isValidPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 12 &&
    password.length <= 1024
  );
}

export function hashPassword(password) {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

export function verifyPassword(passwordHash, password) {
  return argon2.verify(passwordHash, password);
}
