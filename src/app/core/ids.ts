const ID_BYTES = 9;
const PASSWORD_BYTES = 18;

const randomToken = (bytes: number): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(36).padStart(2, '0')).join('');

export const newId = (): string => randomToken(ID_BYTES);

export const newPassword = (): string => randomToken(PASSWORD_BYTES);
