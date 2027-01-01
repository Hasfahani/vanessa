// Locks every photo in assets/images/us/ (kept on Habib's computer only) into assets/locked/.
// The phrase is passed in from outside and is never written to any file:
//   PHOTO_PHRASE="six words here" node tools/lock-photos.mjs
import { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const phrase = (process.env.PHOTO_PHRASE || "").toLowerCase().replace(/[^a-z]+/g, " ").trim();
if (phrase.split(" ").length < 5) throw new Error("Set PHOTO_PHRASE to at least five words.");

const from = new URL("../assets/images/us/", import.meta.url);
const to = new URL("../assets/locked/", import.meta.url);
const iterations = 600000;
const lockFile = new URL("../assets/lock.js", import.meta.url);
const makeKey = (salt) => pbkdf2Sync(phrase, salt, iterations, 32, "sha256");
const open = (secret, data) => {
    try {
        const decipher = createDecipheriv("aes-256-gcm", secret, data.subarray(0, 12));
        decipher.setAuthTag(data.subarray(-16));
        return Buffer.concat([decipher.update(data.subarray(12, -16)), decipher.final()]);
    } catch { return null; }
};

// With the same phrase the lock stays the same, so copies already saved on a phone keep opening.
const before = existsSync(lockFile) ? JSON.parse(readFileSync(lockFile, "utf8").match(/\{.*\}/)[0]) : null;
const oldKey = before && before.iterations === iterations ? makeKey(Buffer.from(before.salt, "base64")) : null;
const same = Boolean(oldKey && open(oldKey, Buffer.from(before.check, "base64")));
const salt = same ? Buffer.from(before.salt, "base64") : randomBytes(16);
const key = same ? oldKey : makeKey(salt);
const lock = (data) => {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    return Buffer.concat([iv, cipher.update(data), cipher.final(), cipher.getAuthTag()]);
};

const photos = readdirSync(from).filter((name) => name.endsWith(".webp"));
if (!photos.length) throw new Error("No photos found in assets/images/us/.");
mkdirSync(to, { recursive: true });
const names = new Set(photos.map((name) => name.replace(".webp", ".bin")));
readdirSync(to).filter((name) => name.endsWith(".bin") && !names.has(name)).forEach((name) => rmSync(new URL(name, to)));
let changed = 0;
photos.forEach((name) => {
    const photo = readFileSync(new URL(name, from));
    const target = new URL(name.replace(".webp", ".bin"), to);
    if (same && existsSync(target) && open(key, readFileSync(target))?.equals(photo)) return;
    writeFileSync(target, lock(photo));
    changed += 1;
});
if (!same) {
    const settings = { salt: salt.toString("base64"), iterations, check: lock(Buffer.from("for vanessa")).toString("base64") };
    writeFileSync(lockFile, `// Made by tools/lock-photos.mjs. Nothing here reveals the phrase.\nconst PHOTO_LOCK = ${JSON.stringify(settings)};\n`);
}
console.log(`${photos.length} photos, ${changed} newly locked. ${same ? "Same lock as before." : "New lock: the phrase changed, so raise ?v= in index.html."}`);
