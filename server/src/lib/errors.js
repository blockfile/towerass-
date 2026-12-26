/** An expected refusal. `status` is the HTTP status, `code` is stable for clients, `message` is shown to players. */
export class GameError extends Error {
  constructor(status, code, message, extra) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}
export const illegal = (code, message) => new GameError(422, code, message);
