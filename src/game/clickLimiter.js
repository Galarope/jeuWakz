/**
 * Accepte au plus `max` clics sur une seconde glissante. Une fenêtre glissante plutôt qu'un délai
 * fixe entre deux clics : un joueur irrégulier mais sous la limite ne perd aucun clic.
 */
export function createClickLimiter(max) {
  const accepted = [];

  return function allow(now) {
    while (accepted.length && now - accepted[0] >= 1000) accepted.shift();
    if (accepted.length >= max) return false;
    accepted.push(now);
    return true;
  };
}
