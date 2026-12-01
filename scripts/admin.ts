import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { z } from "zod";

const argument = process.argv[2];
const creating = argument === "--create";
const email = process.argv[3];
if (!argument || (creating && !z.email().safeParse(email).success)) {
  console.error(
    "Usage: npm run admin -- FIREBASE_USER_UID or npm run admin -- --create EMAIL",
  );
  process.exit(1);
}
if (!process.env.FIREBASE_CLIENT_EMAIL || !process.env.FIREBASE_PRIVATE_KEY) {
  console.error(
    "Configure FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY in .env first.",
  );
  process.exit(1);
}

initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID || "college-admission-c0629",
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
  }),
});

async function promptPassword() {
  if (!process.stdin.isTTY)
    throw Error("Open an interactive terminal to enter the password.");
  const input = createInterface({
    input: process.stdin,
    output: new Writable({
      write(_chunk, _encoding, done) {
        done();
      },
    }),
    terminal: true,
  });
  const abort = new AbortController();
  input.on("SIGINT", () => abort.abort());
  try {
    process.stderr.write("Initial password (hidden): ");
    const password = await input.question("", { signal: abort.signal });
    process.stderr.write("\nConfirm initial password (hidden): ");
    const confirmation = await input.question("", { signal: abort.signal });
    if (password !== confirmation) throw Error("Passwords did not match.");
    if (password.length < 8 || password.length > 128)
      throw Error("Enter a password with 8 to 128 characters.");
    return password;
  } finally {
    input.close();
    process.stderr.write("\n");
  }
}

async function createSuperAdmin() {
  const auth = getAuth();
  // Create the account disabled until the role has been set. Firebase rejects
  // duplicate email addresses before any change to an existing account.
  const user = await auth.createUser({
    email,
    password: await promptPassword(),
    disabled: true,
  });
  try {
    await auth.setCustomUserClaims(user.uid, { superAdmin: true });
    await auth.updateUser(user.uid, { disabled: false });
  } catch {
    console.error(
      `Setup did not finish for UID ${user.uid}. Check this account in Firebase Authentication before retrying.`,
    );
    process.exitCode = 1;
    return;
  }
  console.log(`Super admin created for ${email}. Sign in at /admin.`);
}

async function main() {
  if (creating) return createSuperAdmin();
  const user = await getAuth().getUser(argument);
  const uid = user.uid;
  await getAuth().setCustomUserClaims(uid, {
    ...user.customClaims,
    superAdmin: true,
  });
  console.log(
    "Super-admin role granted. Sign out and back in to refresh the session.",
  );
}
main().catch((error: unknown) => {
  const code = (error as { code?: string }).code;
  if (code === "auth/email-already-exists") {
    console.error(
      "That email already exists. To grant an existing user access, use npm run admin -- FIREBASE_USER_UID.",
    );
  } else if (code && code.startsWith("auth/")) {
    console.error(`Firebase account setup failed (${code}).`);
  } else if (code === "ABORT_ERR") {
    console.error("Account setup cancelled.");
  } else {
    console.error(
      error instanceof Error &&
        [
          "Passwords did not match.",
          "Enter a password with 8 to 128 characters.",
          "Open an interactive terminal to enter the password.",
        ].includes(error.message)
        ? error.message
        : "Account setup failed. Check the Firebase credentials and try again.",
    );
  }
  process.exitCode = 1;
});
