/**
 * Who can open the admin.
 *   npm run admin -- invite "Name" email@example.com   one-time link to choose a password (48 h)
 *   npm run admin -- list
 *   npm run admin -- remove email@example.com
 */
import { createHash, randomBytes } from "node:crypto";
import { Client } from "pg";
import { siteConfig } from "../lib/site";

const usage = 'Use: npm run admin -- invite "Name" email | list | remove email';

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing. Add it to .env.local first.");
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    if (command === "invite") {
      const [name, rawEmail] = args;
      const email = rawEmail?.trim().toLowerCase();
      if (!name || !email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error(usage);
      const token = randomBytes(32).toString("base64url");
      await client.query("delete from admin_invites where email = $1 or expires_at < now()", [email]);
      await client.query(
        "insert into admin_invites (token_hash, email, name, expires_at) values ($1, $2, $3, now() + interval '48 hours')",
        [createHash("sha256").update(token).digest("hex"), email, name],
      );
      // After #, so the secret part never reaches server logs.
      console.log(`\nPrivate link for ${name}, valid for 48 hours and one use:\n\n${siteConfig.url}/admin/bienvenue#${token}\n`);
      console.log("Anyone with this link can take the account. Send it to that person only.");
    } else if (command === "list") {
      const { rows } = await client.query(`select name, email from "user" order by "createdAt"`);
      console.log(rows.length ? rows.map((row) => `${row.name}  ${row.email}`).join("\n") : "No account yet.");
    } else if (command === "remove" && args[0]) {
      const email = args[0].trim().toLowerCase();
      await client.query("delete from admin_invites where email = $1", [email]);
      const { rowCount } = await client.query(`delete from "user" where email = $1`, [email]);
      console.log(rowCount ? `${email} no longer has access.` : `No account for ${email}.`);
    } else throw new Error(usage);
  } finally {
    await client.end();
  }
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
