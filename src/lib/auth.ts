import { SignJWT, jwtVerify } from 'jose';
const cookieName='user'; const alg='HS256';
function secret(){const s=process.env.SESSION_SECRET; if(!s||s.length<32) throw new Error('SESSION_SECRET manquant'); return new TextEncoder().encode(s);} 
export async function createUserCookie(userId:number){ const token= await new SignJWT({uid:userId}).setProtectedHeader({alg}).setIssuedAt().setExpirationTime('7d').sign(secret()); return token; }
export async function readUserIdFromCookie(cookieHeader:string|null){ if(!cookieHeader) return null; const m=cookieHeader.match(/(?:^|; )user=([^;]+)/); if(!m) return null; const token=decodeURIComponent(m[1]); try{ const {payload}= await jwtVerify(token, secret()); return typeof payload.uid==='number'?payload.uid:null; }catch{return null;} }
