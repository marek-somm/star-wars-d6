<template>
	<div class="dicer--container ui-panel">
		<span class="title">{{ t("ui.dicer.title") }}</span>
		<form class="generator" novalidate @submit.prevent="rollDice(generate.dice, generate.pips, generate.comment)">
			<input
				class="dice ui-control"
				id="dice"
				name="dice"
				type="number"
				v-model.number="generate.dice"
				placeholder="1"
				min="1"
				step="1"
				:aria-label="t('ui.dicer.diceAria')"
			/><span class="dice-notation" aria-hidden="true">D+</span>
			<input
				class="pips ui-control"
				id="pips"
				name="pips"
				type="number"
				v-model.number="generate.pips"
				placeholder="0"
				min="0"
				max="2"
				step="1"
				:aria-label="t('ui.dicer.pipsAria')"
			/>
			<input
				class="comment ui-control"
				id="comment"
				name="comment"
				v-model="generate.comment"
				:placeholder="t('ui.dicer.reasonPlaceholder')"
				:aria-label="t('ui.dicer.reasonAria')"
			/>
			<button class="generate ui-button" type="submit" :aria-disabled="rolling">
				{{ t(rolling ? "ui.dicer.rolling" : "ui.dicer.roll") }}
			</button>
		</form>
		<p v-if="tooManyDice" class="roll-error" role="alert">
			{{ t("ui.dicer.tooManyDice", { max: MAX_LOCAL_ROLL_DICE }) }}
		</p>
	</div>

	<Teleport to="body">
		<div v-if="rolling" class="dice-overlay" aria-hidden="true">
			<div ref="diceStage" class="dice-stage">
				<D6Die v-for="(die, index) in roll.visibleDice" :key="index" :value="die.value" :wild="die.wild"
					:delay="die.delay" @toss-start="diceSound.playRoll($event, roll.visibleDice.length)" />
			</div>
		</div>
		<dialog v-if="roll" ref="resultDialog" class="roll-dialog ui-panel" aria-labelledby="dicer-result-title"
			aria-describedby="dicer-result-total">
			<h2 id="dicer-result-title">{{ t("ui.dicer.result") }}</h2>
			<p class="roll-context"><strong>{{ roll.notation }}</strong><span v-if="roll.reason">{{ roll.reason }}</span></p>
			<p id="dicer-result-total" class="roll-total">{{ roll.total }}</p>
			<p class="roll-formula" :tabindex="roll.hiddenDice ? 0 : undefined">
				<span v-for="(part, index) in formulaParts" :key="index" :class="part.kind && `is-${part.kind}`">{{ part.text }}</span>
			</p>
			<form method="dialog">
				<button class="ui-button is-accent" type="submit" autofocus>{{ t("ui.dicer.closeResult") }}</button>
			</form>
		</dialog>
	</Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref } from "vue";
import D6Die from "./D6Die.vue";
import { MAX_LOCAL_ROLL_DICE, rollD6Pool } from "@/utils/dice";
import { createDiceSound } from "@/utils/diceSound";
import { tUi as t } from "@/utils/uiText";

const MAX_VISIBLE_DICE = 16;
const RESULT_DELAY_MS = 900;
const diceSound = createDiceSound();
const generate = reactive({ dice: "", pips: "", comment: "" });
const tooManyDice = ref(false);
const roll = ref(null);
const rolling = ref(false);
const diceStage = ref(null);
const resultDialog = ref(null);
let resultTimeout;

const formulaParts = computed(() => {
	if (!roll.value) return [];
	const { regular, wild, pips, deductions, totalBeforeMinimum, total } = roll.value;
	const terms = [{ text: wild[0], kind: "wild" }];
	if (regular.length) terms.push({ text: regular.join(" + "), kind: "die" });
	terms.push(...wild.slice(1).map((value) => ({ text: value, kind: "wild" })));
	if (pips) terms.push({ text: pips, kind: "pips" });

	const parts = terms.flatMap((term, index) => index ? [{ text: " + " }, term] : [term]);
	if (deductions.length) parts.push({ text: ` − ${deductions.join(" − ")}`, kind: "deduction" });
	parts.push({ text: " = " });
	if (totalBeforeMinimum < total) parts.push({ text: `${totalBeforeMinimum} → ` });
	parts.push({ text: total, kind: "total" });
	if (totalBeforeMinimum < total) parts.push({ text: ` ${t("ui.dicer.minimumLabel")}` });
	return parts;
});

async function rollDice(dice, pips, reason = "") {
	if (rolling.value) return;
	const result = rollD6Pool(dice, pips);
	tooManyDice.value = !result;
	if (!result) return;
	diceSound.unlock();

	const shownWild = result.wild.slice(0, MAX_VISIBLE_DICE);
	const shownRegular = result.regular.slice(0, MAX_VISIBLE_DICE - shownWild.length);
	const visibleDice = [
		{ value: shownWild[0], wild: true, delay: 0 },
		...shownRegular.map((value, index) => ({ value, delay: (index % 5) * 40 })),
		...shownWild.slice(1).map((value, index) => ({ value, wild: true, delay: 1120 + index * 480 })),
	];
	roll.value = {
		...result,
		reason: reason.trim(),
		visibleDice,
		hiddenDice: result.regular.length + result.wild.length - visibleDice.length,
	};
	rolling.value = true;

	await nextTick();
	const animations = diceStage.value?.getAnimations({ subtree: true }) ?? [];
	if (animations.length) {
		await Promise.allSettled(animations.map((animation) => animation.finished));
		diceSound.stop();
	} else if (diceStage.value) {
		diceSound.playImpacts(visibleDice.length);
	}
	if (!resultDialog.value) return;

	resultTimeout = window.setTimeout(() => {
		rolling.value = false;
		resultDialog.value?.showModal();
	}, RESULT_DELAY_MS);
}

defineExpose({ rollDice });

onBeforeUnmount(() => {
	window.clearTimeout(resultTimeout);
	diceSound.close();
});
</script>

<style lang="scss" scoped>
.dicer--container {
	width: 100%;
	display: flex;
	flex-direction: row;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 0.8rem;
	padding: 0.65rem 0.9rem;
	background: rgba(29, 27, 24, 0.72);

	.title {
		width: auto;
		font-weight: 750;
		font-size: 0.73rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--color-cyan);
	}

	.generator {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.45rem;
		color: var(--color-muted);

		.dice-notation {
			font-size: 0.84rem;
			font-weight: 700;
		}

		.dice,
		.pips {
			width: 3rem;
			-webkit-appearance: none;
			-moz-appearance: textfield;
			margin: 0;
		}

		input {
			min-height: 2.25rem;
			padding: 0.35rem 0.55rem;

			&:focus {
				outline: 2px solid rgba(242, 193, 78, 0.42);
				outline-offset: 2px;
			}
		}

		.comment {
			width: min(14rem, 48vw);
		}

		.generate {
			min-width: 6.2rem;
			min-height: 2.25rem;
			border: 1px solid rgba(242, 193, 78, 0.55);
			background: var(--color-accent);
			color: var(--color-on-accent);
			padding: 0.35rem 0.85rem;

			&:hover {
				background: #ffd56a;
				color: var(--color-on-accent);
			}

			&[aria-disabled="true"] {
				cursor: wait;
			}
		}
	}
}

@media (max-width: 640px) {
	.dicer--container {
		align-items: flex-start;

		.generator {
			display: grid;
			grid-template-columns: 3.4rem auto 3.4rem minmax(8rem, 1fr) auto;
			align-items: center;
			justify-content: stretch;
			width: 100%;

			input,
			.generate {
				min-height: 2.75rem;
			}

			.comment {
				width: 100%;
			}
		}
	}
}

@media (max-width: 430px) {
	.dicer--container {
		padding: 0.8rem;

		.generator {
			align-items: stretch;
			grid-template-columns: 3.15rem max-content 3.15rem minmax(0, 1fr);

			.dice,
			.pips {
				width: 100%;
			}

			.generate {
				grid-column: 4;
				grid-row: 1;
				min-width: 0;
				padding-inline: 0.25rem;
			}

			.comment {
				grid-column: 1 / -1;
				grid-row: 2;
			}
		}
	}
}
.roll-error {
	width: 100%;
	margin: 0;
	color: #ffad9a;
	font-size: 0.85rem;
}

.dice-overlay {
	position: fixed;
	inset: 0;
	z-index: 20;
	display: grid;
	place-items: center;
	padding: 1.5rem;
	pointer-events: none;
}

.dice-stage {
	display: flex;
	justify-content: center;
	flex-wrap: wrap;
	width: min(100%, 56rem);
}

.roll-dialog {
	width: min(25rem, calc(100% - 2rem));
	padding: 1.15rem;
	border-color: var(--color-border);
	color: var(--color-text);
	text-align: center;

	&::backdrop {
		background: var(--overlay-backdrop);
	}

	h2 {
		margin: 0 0 0.35rem;
		font-size: 1.1rem;
	}

	button {
		width: 100%;
		margin-top: 1rem;
	}
}

.roll-context {
	display: flex;
	justify-content: center;
	flex-wrap: wrap;
	gap: 0.25rem 0.6rem;
	margin: 0;
	color: var(--color-muted);
	overflow-wrap: anywhere;
}

.roll-total {
	margin: 0.3rem 0;
	color: var(--color-accent);
	font-size: 3rem;
	font-variant-numeric: tabular-nums;
	font-weight: 750;
	line-height: 1.2;
}

.roll-formula {
	max-block-size: min(8rem, 24dvh);
	margin: 0;
	overflow: auto;
	overflow-wrap: anywhere;
	color: var(--color-muted);
	font-size: 0.95rem;
	font-variant-numeric: tabular-nums;

	.is-die { color: var(--color-text); }
	.is-wild { color: var(--color-cyan); }
	.is-pips { color: #c5b5f3; }
	.is-deduction { color: #ffad9a; }
	.is-total {
		color: var(--color-accent);
		font-weight: 750;
	}
}
</style>
