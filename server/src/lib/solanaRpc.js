/** `code` is the node's own number for a refusal, or null when no usable answer came: then nothing is known. */
export class RpcError extends Error {
  constructor(method, message, code = null, data = null) {
    super(`${method}: ${message}`);
    this.code = code;
    this.data = data;
  }
}

/**
 * rpc(method, params) asks a Solana node and returns its `result`. Everything that touches the chain goes through one of
 * these, so a test can stand in for the whole network. The address may hold a key, so no message ever contains it.
 */
export function solanaRpc(url, { timeoutMs = 8000 } = {}) {
  let id = 0;
  return async function rpc(method, params = []) {
    id += 1;
    let answer;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.status === 429) throw new RpcError(method, 'the node asks for fewer questions (429)');
      // Refusals can come with status 400 or 500 and still say why.
      answer = await res.json().catch(() => null);
      if (!answer) throw new RpcError(method, `no answer (status ${res.status})`);
    } catch (err) {
      if (err instanceof RpcError) throw err;
      throw new RpcError(method, err.name === 'TimeoutError' ? 'no answer in time' : 'could not be reached');
    }
    if (answer.error) throw new RpcError(method, String(answer.error.message), Number(answer.error.code), answer.error.data ?? null);
    if (!('result' in answer)) throw new RpcError(method, 'an answer without a result');
    return answer.result;
  };
}
