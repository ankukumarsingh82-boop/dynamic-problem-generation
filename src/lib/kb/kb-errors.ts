export class KbApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = "KbApiError";
  }
}
