// Der Uno kennt nur Bytes. Texte sind im Rechenkern deshalb Bytefolgen in UTF-8, ein ä hat zwei. Erst der serielle Monitor macht wieder Buchstaben daraus.
const ENC = new TextEncoder(), DEC = new TextDecoder();
export const bytes = (s) => (/^[\x00-\x7f]*$/.test(s) ? s : String.fromCharCode(...ENC.encode(s)));
export const lesbar = (s) => (/^[\x00-\x7f]*$/.test(s) ? s : DEC.decode(Uint8Array.from(s, (c) => c.charCodeAt(0))));
