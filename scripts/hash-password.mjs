// Prints the Argon2id hash of a password for JUNE_OWNER_PASSWORD_HASH. The password itself is never stored.
//   npm run hash-password
import { hash } from "@node-rs/argon2";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";

let muted = false;
const output = new Writable({
  write(chunk, encoding, done) {
    if (!muted) process.stdout.write(chunk, encoding);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: true });

function ask(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    muted = true; // don't echo what is typed
    rl.question("", (answer) => {
      muted = false;
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const password = await ask("New password (at least 12 characters): ");
if (password.length < 12) {
  console.error("Too short. Use at least 12 characters; a few random words work well.");
  process.exit(1);
}
if ((await ask("Again: ")) !== password) {
  console.error("They don't match.");
  process.exit(1);
}
rl.close();
const hashed = await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
// Base64, because env files and shells would read the hash's $ signs as variables.
const encoded = `b64:${Buffer.from(hashed).toString("base64url")}`;
console.log(`\nPut this line in .env.local:\nJUNE_OWNER_PASSWORD_HASH=${encoded}`);
