// Which names are fit for the game: shared by fetch-answers.mjs and grow.mjs.
// Only names a player can type and the game will use: Latin letters, no codes (titles may have digits).
const TITLES = /film|show|game|band|singer|app or|company|football|programming|airline|university|character/
export const good = (n, k) => TITLES.test(k) ? /^[\p{Script=Latin}\p{M}\d .,:!?+#/'’&·-]{2,40}$/u.test(n) && !/^\d+$/.test(n) : /^[\p{Script=Latin}\p{M} .,'’&·-]{3,33}$/u.test(n) && n !== n.toUpperCase()
// Unsuitable for a party game, or not an answer.
export const DROP = /hitler|nazi|national socialist|rolf harris|savile|kevin spacey|bill cosby|weinstein|putin|stalin|\bsex\b(?! and the city| education| pistols)|dildo|vibrator|vagina|penis|butt plug|erotic|striptease|lap dance|bondage|concentration camp|auschwitz|holocaust|genocide|massacre|^anti-|yellow peril|^pedophobia|grand prix|^art$|^(sport|football) in |^wikipedia:|baculum|erotophobia|sexophobi|love egg|genital|koteka/i
export const RUDE = /penis|\bsex\b(?! and the city| education| pistols)|foocubus|vibrator|nigg[ae]/i
// Too adult or crude for anything grow.mjs adds: nobody reads its answers before they go online.
export const ADULT = /\b(strip(per|pers|ping|poker|tease| poker| club| game| or dare)|nud(e|es|ity|ist)|naked|topless|sex\w*|porn\w*|erotic\w*|fetish\w*|bdsm|condoms?|breasts?|cleavage|orgasm\w*|masturbat\w*|prostitut\w*|brothels?|whores?|sluts?|rap(e|ist)|fuck\w*|shit\w*|cunts?|pussy|bitch\w*|bastards?|arse\w*|anal|anus|rect(al|um)|urin(e|al|ary|als)|urinat\w*|f(a?)ec(es|al)|enemas?|semen|sperm|genital\w*|scrotum|suicid\w*|marry|gay chicken|smash or pass|(seven|7) minutes in heaven)\b/i
// A topic about the thing, not the thing itself, such as "Shoe size".
export const ABOUT = /\b(size|\w*making|evidence|construction|recycling|industry|manufacturing|abandoned|drinking from|drug delivery|analysis)\b/i
