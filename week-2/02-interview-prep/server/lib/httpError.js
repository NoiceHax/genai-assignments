// An error that already knows its HTTP status. Thrown by controllers, turned into JSON by app.js.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
