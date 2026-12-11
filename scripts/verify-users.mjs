// Read-only verification helper: lists users and mints JWT session tokens.
// Usage: node scripts/verify-users.mjs            -> list users
//        node scripts/verify-users.mjs token <id> -> print JWT for user id
import { createClient } from '@supabase/supabase-js';
import { SignJWT } from 'jose';
import { readFileSync } from 'fs';

const env = Object.fromEntries(
  readFileSync('.env', 'utf8').split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const JWT_SECRET = 'spark-secret-key-sma-presiden-2026';
const key = new TextEncoder().encode(JWT_SECRET);

const [, , cmd, idArg] = process.argv;

if (cmd === 'token') {
  const { data: user, error } = await supabase.from('users').select('*').eq('id', Number(idArg)).single();
  if (error || !user) { console.error('user not found', error?.message); process.exit(1); }
  const token = await new SignJWT({
    id: user.id, nomor_induk: user.nomor_induk, name: user.name,
    role: user.role, kelas: user.kelas, angkatan: user.angkatan,
  }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('1h').sign(key);
  console.log(token);
  process.exit(0);
}

const { data, error } = await supabase
  .from('users')
  .select('id, nomor_induk, name, role, kelas, angkatan, wali_kelas')
  .order('role').order('id');
if (error) { console.error(error.message); process.exit(1); }
for (const u of data) console.log(`${u.id}\t${u.role}\t${u.nomor_induk}\t${u.name}\tkelas=${u.kelas}\twali_kelas=${u.wali_kelas}`);
