/** A reason to leave a file alone. The message is written for the repository owner. */
export class Leave extends Error {
  /** @param later true when it is only trouble for now: keep the file exactly as it is and try again tomorrow. */
  constructor(message, later = false) {
    super(message);
    this.later = later;
    this.name = "Leave";
  }
}
