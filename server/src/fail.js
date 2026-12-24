// An answer the person can read, with its status code.
export const fail = (status, message, extra) => Object.assign(new Error(message), { status, expose: true, extra });
