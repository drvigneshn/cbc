import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, getDoc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';

const ADMIN='n.vignesh.1996@gmail.com';
const env = await initializeTestEnvironment({
  projectId: 'demo-cbc',
  firestore: { rules: readFileSync("firestore.rules",'utf8'), host:'127.0.0.1', port:8080 }
});
const aliceEmail='alice@example.com', bobEmail='bob@example.com';
const alice = env.authenticatedContext('aliceUid',{ email: aliceEmail }).firestore();
const bob   = env.authenticatedContext('bobUid',  { email: bobEmail  }).firestore();
const anon  = env.unauthenticatedContext().firestore();
const admin = env.authenticatedContext('adminUid',{ email: ADMIN }).firestore();

let pass=0, fail=0;
async function check(name, p){ try{ await p; console.log('  PASS  '+name); pass++; }
  catch(e){ console.log('  FAIL  '+name+'  ('+(e.message||e).split('\n')[0].slice(0,80)+')'); fail++; } }

// seed data with rules OFF
await env.withSecurityRulesDisabled(async c=>{
  const d=c.firestore();
  await setDoc(doc(d,'codelogs/bobLog'),{owner:'bobUid', weightKg:12, events:[{t:'00:00',e:'start'}]});
  await setDoc(doc(d,'access/'+aliceEmail),{email:aliceEmail,status:'pending',plan:'free',expiresAt:null});
  await setDoc(doc(d,'access/'+bobEmail),  {email:bobEmail,status:'approved',plan:'paid',expiresAt:Date.now()-86400000}); // expired paid
});

console.log('\n--- STEP 1: access control (logged-out & cross-user) ---');
await check('logged-out user cannot read a code log',            assertFails(getDoc(doc(anon,'codelogs/bobLog'))));
await check("user A cannot read user B's code log",              assertFails(getDoc(doc(alice,'codelogs/bobLog'))));
await check('user B CAN read their own code log',                assertSucceeds(getDoc(doc(bob,'codelogs/bobLog'))));
await check("user A cannot delete user B's code log",            assertFails(deleteDoc(doc(alice,'codelogs/bobLog'))));
await check('user A cannot create a log stamped owner=B (spoof)',assertFails(setDoc(doc(alice,'codelogs/x1'),{owner:'bobUid'})));
await check('user A CAN create a log stamped with own uid',      assertSucceeds(setDoc(doc(alice,'codelogs/x2'),{owner:'aliceUid',events:[]})));

console.log('\n--- STEP 1: privilege escalation (admin / role / approval) ---');
await check('normal user cannot send status:approved on own access (self-approve)', assertFails(updateDoc(doc(alice,'access/'+aliceEmail),{status:'approved',plan:'free'})));
await check('normal user cannot grant self a paid plan',         assertFails(updateDoc(doc(alice,'access/'+aliceEmail),{plan:'paid',expiresAt:Date.now()+9e9})));
await check('normal user cannot read ANOTHER user\'s access doc',assertFails(getDoc(doc(alice,'access/'+bobEmail))));
await check('admin CAN read any code log',                       assertSucceeds(getDoc(doc(admin,'codelogs/bobLog'))));
await check('admin CAN approve an access request',               assertSucceeds(updateDoc(doc(admin,'access/'+aliceEmail),{status:'approved'})));

console.log('\n--- STEP 2: the "delete-your-blocker" bypass (DESIRED = blocked) ---');
await env.withSecurityRulesDisabled(async c=>{ await setDoc(doc(c.firestore(),'access/'+aliceEmail),{email:aliceEmail,status:'pending',plan:'free',expiresAt:null}); });
await check('PENDING user cannot delete own access doc to escape approval', assertFails(deleteDoc(doc(alice,'access/'+aliceEmail))));
await check('EXPIRED-paid user cannot delete own access doc to go free',    assertFails(deleteDoc(doc(bob,'access/'+bobEmail))));
await env.withSecurityRulesDisabled(async c=>{ await setDoc(doc(c.firestore(),'access/'+aliceEmail),{email:aliceEmail,status:'approved',plan:'free',expiresAt:null}); });
await check('approved-FREE user CAN still delete own access (account deletion preserved)', assertSucceeds(deleteDoc(doc(alice,'access/'+aliceEmail))));

console.log('\n--- STEP 2: data model catch-all ---');
await check('user cannot read an arbitrary other collection', assertFails(getDoc(doc(alice,'secrets/x'))));
await check('user cannot write an arbitrary other collection',assertFails(setDoc(doc(alice,'secrets/x'),{a:1})));

await env.cleanup();
console.log('\nRESULT: '+pass+' passed, '+fail+' failed');
process.exit(fail?1:0);
