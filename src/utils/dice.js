export const rollDiceKey = Symbol("rollDice");

function toNumber(value) {
	const number = Number(value);
	return Number.isFinite(number) ? number : 0;
}

function normalizeDiceParts(diceValue, pipsValue, minDice = 0) {
	const dice = Math.max(Math.trunc(toNumber(diceValue)), minDice);
	const pips = Math.max(Math.trunc(toNumber(pipsValue)), 0);

	return {
		dice: dice + Math.floor(pips / 3),
		pips: pips % 3,
	};
}

export function formatDiceParts(dice, pips) {
	return pips > 0 ? `${dice}D+${pips}` : `${dice}D`;
}

export function getDiceParts(stat = {}, skill = {}) {
	if (skill.adv) {
		return normalizeDiceParts(skill.dice, skill.pips);
	}

	return normalizeDiceParts(
		toNumber(skill.dice) + toNumber(stat.dice),
		toNumber(skill.pips) + toNumber(stat.pips)
	);
}

export function formatDice(stat = {}, skill = {}) {
	const { dice, pips } = getDiceParts(stat, skill);
	return formatDiceParts(dice, pips);
}

export function getRollCommand(stat = {}, skill = {}) {
	const { dice, pips } = getDiceParts(stat, skill);
	const name = skill.name || stat.name || "";
	return getRollCommandFromDice(dice, pips, name);
}

export function getRollCommandFromDice(diceValue, pipsValue = 0, comment = "") {
	const { dice, pips } = normalizeDiceParts(diceValue, pipsValue, 1);
	const regularDice = dice - 1;
	const pipsText = pips > 0 ? `+${pips}` : "";
	const prefix = regularDice > 0 ? `${regularDice}d6+` : "";
	const label = formatDiceParts(dice, pips);

	return `${prefix}1d6ie6${pipsText} !${comment} (${label})`;
}

export const MAX_LOCAL_ROLL_DICE = 1000;

export function rollD6Pool(diceValue, pipsValue) {
	const { dice, pips } = normalizeDiceParts(diceValue, pipsValue, 1);
	if (dice > MAX_LOCAL_ROLL_DICE) return null;

	const rollDie = () => Math.floor(Math.random() * 6) + 1;
	const regular = Array.from({ length: dice - 1 }, rollDie);
	const wild = [];
	let wildValue;
	do {
		wildValue = rollDie();
		wild.push(wildValue);
	} while (wildValue === 6);

	const regularTotal = regular.reduce((sum, value) => sum + value, 0);
	const wildTotal = wild.reduce((sum, value) => sum + value, 0);
	const deductions = wild[0] === 1 ? [1] : [];
	if (deductions.length && regular.length) deductions.push(Math.max(...regular));
	const penalty = deductions.reduce((sum, value) => sum + value, 0);
	const totalBeforeMinimum = regularTotal + wildTotal + pips - penalty;
	const total = Math.max(1, totalBeforeMinimum);
	return { notation: formatDiceParts(dice, pips), pips, regular, wild, deductions, totalBeforeMinimum, total };
}
