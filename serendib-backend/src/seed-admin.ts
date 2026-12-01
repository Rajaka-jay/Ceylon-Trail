import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "./db.js";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email && !password && process.argv.includes("--if-configured")) {
    console.log("Admin bootstrap skipped: no credentials configured.");
    return;
  }
  if (!email || !password) {
    throw new Error("Set both ADMIN_EMAIL and ADMIN_PASSWORD to create an admin account.");
  }
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
    throw new Error("ADMIN_EMAIL must be a valid email address.");
  }
  if (password.length < 12 || password.length > 128) {
    throw new Error("ADMIN_PASSWORD must contain between 12 and 128 characters.");
  }

  // Deployment bootstrap creates missing accounts; it never resets an existing password.
  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (existing) {
    console.log("Admin account already exists; password preserved.");
    return;
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.adminUser.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash, role: "admin" },
  });
  console.log("Admin account ready.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
