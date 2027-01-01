// Locks every photo in assets/images/us/ (kept on Habib's computer only) into assets/locked/.
// The phrase is passed in from outside and is never written to any file:
//   PHOTO_PHRASE="six words here" node tools/lock-photos.mjs
import { createCipheriv, pbkdf2Sync, randomBytes } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const phrase = (process.env.PHOTO_PHRASE || "").toLowerCase().replace(/[^a-z]+/g, " ").trim();
if (phrase.split(" ").length < 5) throw new Error("Set PHOTO_PHRASE to at least five words.");

const from = new URL("../assets/images/us/", import.meta.url);
const to = new URL("../assets/locked/", import.meta.url);
const iterations = 600000;
const salt = randomBytes(16);
const key = pbkdf2Sync(phrase, salt, iterations, 32, "sha256");
const lock = (data) => {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    return Buffer.concat([iv, cipher.update(data), cipher.final(), cipher.getAuthTag()]);
};

const photos = readdirSync(from).filter((name) => name.endsWith(".webp"));
if (!photos.length) throw new Error("No photos found in assets/images/us/.");
mkdirSync(to, { recursive: true });
readdirSync(to).filter((name) => name.endsWith(".bin")).forEach((name) => rmSync(new URL(name, to)));
photos.forEach((name) => writeFileSync(new URL(name.replace(".webp", ".bin"), to), lock(readFileSync(new URL(name, from)))));
const settings = { salt: salt.toString("base64"), iterations, check: lock(Buffer.from("for vanessa")).toString("base64") };
writeFileSync(new URL("../assets/lock.js", import.meta.url), `// Made by tools/lock-photos.mjs. Nothing here reveals the phrase.\nconst PHOTO_LOCK = ${JSON.stringify(settings)};\n`);
console.log(`${photos.length} photos locked.`);
