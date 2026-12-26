/** Wallets prove who somebody is. Nothing here can pay, hold or move anything. */
export const WALLET_KINDS = ['solana', 'evm'];

/** Robinhood's own Ethereum-type network, in the form wallets expect. */
export const ROBINHOOD_CHAIN = {
  id: 4663,
  chainId: '0x1237',
  chainName: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: ['https://rpc.mainnet.chain.robinhood.com'],
  blockExplorerUrls: ['https://robinhoodchain.blockscout.com'],
};

/** `7xKX…9fPq` or `0x12ab…89EF`. */
export const shortAddress = (address) => `${address.slice(0, address.startsWith('0x') ? 6 : 4)}…${address.slice(-4)}`;

/** A public page about the address. */
export const explorerUrl = (kind, address) =>
  kind === 'solana' ? `https://explorer.solana.com/address/${address}` : `${ROBINHOOD_CHAIN.blockExplorerUrls[0]}/address/${address}`;

/**
 * The exact Sign-In With Solana text for an input and the address that signs it. Wallets that know the standard write
 * this text themselves; for the others the client asks for it as a plain message. The server compares it byte for byte.
 * No chain id: Phantom refuses, without a word to the player, when it differs from the network the wallet is set to.
 */
export function siwsText(input, address) {
  const fields = [
    ['URI', input.uri],
    ['Version', input.version],
    ['Nonce', input.nonce],
    ['Issued At', input.issuedAt],
    ['Expiration Time', input.expirationTime],
  ].map(([name, value]) => `${name}: ${value}`);
  return `${input.domain} wants you to sign in with your Solana account:\n${address}\n\n${input.statement}\n\n${fields.join('\n')}`;
}
