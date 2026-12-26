// One real sale on Solana's test network, in SOL and in a token made for it, with keys made here and worth nothing.
//   node scripts/try-payment.mjs
// The first run prints an address. Give it 0.1 free SOL at https://faucet.solana.com (devnet), then run it again.
// It works on devnet only. The game itself never has a key.
import { generateKeyPairSync, createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chainUrl, unitsText } from '../../shared/src/coins.js';
import { fromBase58, toBase58 } from '../src/lib/base58.js';
import { accept, agree, look, offer, openTill, paySettings, send, verdict } from '../src/lib/pay.js';
import { solanaRpc } from '../src/lib/solanaRpc.js';
import { PROGRAM, computeLimit, memo, message, openTokenAccount, readTransaction, sendSol, tokenAccountOf } from '../src/lib/solanaTx.js';

const URL_DEVNET = 'https://api.devnet.solana.com';
const FINAL = { commitment: 'finalized' };
const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });
const node = solanaRpc(URL_DEVNET, { timeoutMs: 15_000 });
// The public node wants no more than a few questions a second.
let last = Promise.resolve();
const rpc = async (...ask) => {
  last = last.then(() => pause(260));
  await last;
  return node(...ask);
};

function wallet(privateKey = generateKeyPairSync('ed25519').privateKey) {
  const address = toBase58(createPublicKey(privateKey).export({ format: 'der', type: 'spki' }).subarray(-32));
  return { address, privateKey, sign: (bytes) => sign(null, bytes, privateKey) };
}

const folder = fileURLToPath(new URL('../.data/', import.meta.url));
const file = `${folder}devnet-buyer.pem`;
if (!existsSync(file)) {
  mkdirSync(folder, { recursive: true });
  writeFileSync(file, wallet().privateKey.export({ format: 'pem', type: 'pkcs8' }), { mode: 0o600 });
}
const buyer = wallet(createPrivateKey(readFileSync(file)));
const [seller, treasury, mint] = [wallet(), wallet(), wallet()];
const { value: balance } = await rpc('getBalance', [buyer.address, FINAL]);

/** Preparations: signed by the buyer and whoever else has to. */
async function prepare(what, instructions, ...signers) {
  const { value } = await rpc('getLatestBlockhash', [FINAL]);
  const bytes = message({ payer: buyer.address, blockhash: value.blockhash, instructions });
  const all = [buyer, ...signers];
  const wire = Buffer.concat([Buffer.from([all.length]), ...all.map((one) => one.sign(bytes)), bytes]).toString('base64');
  const signature = await rpc('sendTransaction', [wire, { encoding: 'base64', preflightCommitment: 'finalized' }]);
  for (let i = 0; i < 60; i += 1) {
    const [status] = (await rpc('getSignatureStatuses', [[signature], { searchTransactionHistory: true }])).value;
    if (status?.confirmationStatus === 'finalized') {
      if (status.err) throw new Error(`${what} failed: ${JSON.stringify(status.err)}`);
      console.log(`${what}: ${chainUrl('devnet', 'tx', signature)}`);
      return;
    }
    await pause(700);
  }
  throw new Error(`${what} did not land. Run this again.`);
}

async function sale(token, price) {
  const settings = paySettings({ TREASURY_WALLET: treasury.address, MARKET_TOKEN: token, SOLANA_NETWORK: 'devnet', SOLANA_RPC_URL: URL_DEVNET });
  if (!settings.on) throw new Error(settings.wrong);
  const till = await openTill(settings, rpc);
  till.warnings.forEach((text) => console.log(`  Note: ${text}`));
  const terms = agree(till, { id: 'trial', buyer: buyer.address, seller: seller.address, price });
  const attempt = await offer(rpc, terms);
  const { signed } = readTransaction(Buffer.from(attempt.transaction, 'base64'));
  const { signature, wire } = accept(terms, attempt, Buffer.concat([Buffer.from([1]), buyer.sign(signed), signed]).toString('base64'));
  const started = Date.now();
  const refused = await send(rpc, terms, attempt, wire);
  const attempts = [{ ...attempt, signature }];
  for (;;) {
    const seen = await look(rpc, terms, attempts);
    const what = verdict({ attempts, until: 0 }, seen);
    if (what !== 'wait') {
      const text = (units) => `${unitsText(units, till.coin.decimals)} ${till.coin.symbol}`;
      console.log(`${what} after ${((Date.now() - started) / 1000).toFixed(1)} s. Price ${text(price)}, seller ${text(terms.gets)}, treasury ${text(terms.fee)}`);
      console.log(`  ${chainUrl('devnet', 'tx', signature)}`);
      if (what === 'release') console.log('  Not paid.', refused?.text ?? seen.failed?.text ?? '');
      return what === 'hand over';
    }
    if (!refused && seen.left) await send(rpc, terms, attempt, wire, { again: true });
    await pause(700);
  }
}

async function trial() {
  const reference = wallet().address;
  const give = (to, lamports) => sendSol({ from: buyer.address, to, lamports, reference });
  await prepare('Seller and treasury got a little SOL', [give(seller.address, 2_000_000), give(treasury.address, 2_000_000)]);
  const inSol = await sale('SOL', 4_000_001);

  const SPACE = 82;
  const u64 = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b; };
  const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
  const program = PROGRAM.token2022;
  const key = (address) => fromBase58(address, 32);
  const deposit = await rpc('getMinimumBalanceForRentExemption', [SPACE, FINAL]);
  const holds = (owner) => openTokenAccount({ payer: buyer.address, account: tokenAccountOf(owner, mint.address, program), owner, mint: mint.address, program });
  const signer = (address) => ({ address, signer: true, writable: true });
  await prepare('A token was made for this trial', [
    computeLimit(200_000), memo('The Ascension, trial token without any value'),
    { program: PROGRAM.system, accounts: [signer(buyer.address), signer(mint.address)], data: Buffer.concat([u32(0), u64(deposit), u64(SPACE), key(program)]) },
    { program, accounts: [{ address: mint.address, writable: true }], data: Buffer.concat([Buffer.from([20, 6]), key(buyer.address), Buffer.from([0])]) },
    holds(buyer.address), holds(treasury.address),
    { program, accounts: [{ address: mint.address, writable: true }, { address: tokenAccountOf(buyer.address, mint.address, program), writable: true }, signer(buyer.address)], data: Buffer.concat([Buffer.from([7]), u64(1_000_000_000)]) },
  ], mint);
  const inToken = await sale(mint.address, 123_456_789);
  return inSol && inToken;
}

if (balance < 30_000_000) {
  console.log(`The test wallet has ${unitsText(balance, 9)} SOL. Give ${buyer.address} 0.1 SOL at https://faucet.solana.com with devnet chosen, then run this again.`);
} else {
  process.exitCode = await trial() ? 0 : 1;
}
