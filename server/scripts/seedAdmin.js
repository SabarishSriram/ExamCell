require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const bcrypt = require("bcryptjs");
const prisma = require("../prisma/prismaClient");

// Extra admin accounts that are ensured on every container start.
// The password is only used when the account is first created, so changing
// a password from the UI is never overwritten by a redeploy.
const EXTRA_ADMINS = [
  { email: "karthikeyan@srmist.edu.in", password: "examcell@123" },
  { email: "angayarkanni@srmist.edu.in", password: "examcell@123" },
];

// Creates the user if missing, and always restores the admin role.
async function ensureAdmin({ email, password }) {
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    if (existing.role !== "admin") {
      await prisma.user.update({ where: { email }, data: { role: "admin" } });
      console.log(`Admin role restored: ${email}`);
    } else {
      console.log(`Admin user already exists: ${email}`);
    }
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.create({ data: { email, passwordHash, role: "admin" } });
  console.log(`Admin user created: ${email}`);
}

async function main() {
  const email = process.env.admin_email;
  const password = process.env.admin_password;

  if (!email || !password) {
    console.error("Missing admin_email or admin_password in .env");
    process.exit(1);
  }

  // Primary admin from .env, then the fixed extra admins.
  await ensureAdmin({ email, password });
  for (const admin of EXTRA_ADMINS) {
    await ensureAdmin(admin);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
