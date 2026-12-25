/** A reason to leave a file alone. The message is written for the repository owner. */
export class Leave extends Error {
  constructor(message) {
    super(message);
    this.name = "Leave";
  }
}
