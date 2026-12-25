// How a customer feels. Moods: delighted, happy, calm, restless, sad, angry.
const AFTER = { sempurna: 'delighted', sedap: 'happy', bolehlah: 'sad', gagal: 'angry' };

/** While waiting. share = patience / patienceMax. */
export const waitMood = share => share > 0.6 ? 'happy' : share > 0.35 ? 'calm' : share > 0.15 ? 'restless' : 'angry';

/** After the plate lands. */
export const serveMood = grade => AFTER[grade];
