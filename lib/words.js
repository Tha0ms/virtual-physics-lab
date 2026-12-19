// Words that strangers will read: what isn't allowed in them.
export const RUDE = /fuck|shit|cunt|bitch|wank|twat|bollock|bastard|slut|whore|nigg|faggot|paki|retard|rapist|nazi|hitler|penis|vagina|porn|dildo/;
export const plain = (t) => t.toLowerCase().replace(/[013457_]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' }[c] || ''));
export const rude = (t) => RUDE.test(plain(t)) || RUDE.test(t.toLowerCase()) || RUDE.test(plain(t).replace(/[^a-z]/g, ''));
export const personal = (t) => /[\w.+-]+@[\w-]+\.\w/.test(t) || /(?:\+?\d[\s-]?){10,}/.test(t);
/** Links and ways to contact someone: nobody should be able to arrange to talk somewhere else. */
export const contact = (t) => /https?:|www\.|\b[\w-]+\.(com|co|uk|net|org|gg|me|io|app|dev)\b|@\w|\b(snap(chat)?|insta(gram)?|tik ?tok|discord|whats ?app|telegram|add me|dm me|message me|my number)\b/i.test(t);
