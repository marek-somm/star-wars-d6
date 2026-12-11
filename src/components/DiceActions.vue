<template>
	<span class="dice-actions" :class="{ 'dice-actions--featured': submit }">
		<button class="dice-actions__roll ui-button" :type="submit ? 'submit' : 'button'"
			:aria-label="rollLabel" :title="rollTitle || rollLabel" :aria-disabled="rolling || undefined"
			@click.stop="requestRoll">
			{{ label }}
		</button>
		<button class="dice-actions__copy ui-button" type="button" :aria-label="copyLabel" :title="copyLabel"
			:class="{ 'is-copied': status === 'copied', 'is-error': status === 'copyFailed' }" @click.stop.prevent="copyCommand">
			<span class="dice-actions__icon" aria-hidden="true"></span>
			<span v-if="submit" class="dice-actions__caption" aria-hidden="true">
				<span :class="{ 'is-hidden': message }">{{ t("ui.dicer.copyCommand") }}</span>
				<span v-if="message">{{ message }}</span>
			</span>
		</button>
		<span class="dice-actions__status" :class="{ 'has-message': message }" role="status">{{ message }}</span>
	</span>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from "vue";
import { copyToClipboard } from "@/utils/clipboard";
import { tUi as t } from "@/utils/uiText";

const props = defineProps({
	label: { type: String, required: true },
	command: { type: String, required: true },
	name: { type: String, default: "" },
	rollTitle: { type: String, default: "" },
	submit: Boolean,
	rolling: Boolean,
});

const emit = defineEmits(["roll"]);
const status = ref("");
const message = computed(() => status.value ? t(`ui.dicer.${status.value}`) : "");
const rollLabel = computed(() => props.name ? `${t("ui.dicer.rollFor", { name: props.name })} (${props.label})` : undefined);
const copyLabel = computed(() => props.name ? t("ui.dicer.copyFor", { name: props.name }) : t("ui.dicer.copyCommand"));
let copyAttempt = 0;
let feedbackTimeout;

function requestRoll(event) {
	if (props.submit) return;
	event.preventDefault();
	emit("roll");
}

async function copyCommand() {
	const attempt = ++copyAttempt;
	window.clearTimeout(feedbackTimeout);
	status.value = "";
	const copied = await copyToClipboard(props.command);
	if (attempt !== copyAttempt) return;
	status.value = copied ? "copied" : "copyFailed";
	feedbackTimeout = window.setTimeout(() => { status.value = ""; }, 1800);
}

onBeforeUnmount(() => {
	copyAttempt += 1;
	window.clearTimeout(feedbackTimeout);
});
</script>

<style lang="scss" scoped>
.dice-actions {
	position: relative;
	display: inline-grid;
	grid-template-columns: auto auto;
	align-items: stretch;
	border: 1px solid rgba(103, 213, 200, 0.3);
	border-radius: var(--radius-sm);
	vertical-align: middle;
	white-space: nowrap;
}

.dice-actions__roll.ui-button,
.dice-actions__copy.ui-button {
	min-height: var(--dice-action-height, var(--dice-default-height, 1.9rem));
	border: 0;
	padding: 0.2rem var(--dice-action-padding, 0.55rem);
	font-size: var(--dice-action-text, 0.84rem);
	line-height: 1.1;

	&:focus-visible {
		z-index: 1;
		outline-offset: -2px;
	}
}

.dice-actions__roll.ui-button {
	min-width: var(--dice-roll-width, 2.85rem);
	border-radius: var(--radius-sm) 0 0 var(--radius-sm);
	background: var(--surface-cyan);
	color: var(--color-cyan);
	font-variant-numeric: tabular-nums;
	font-weight: 850;

	&:hover {
		background: var(--surface-accent);
		color: var(--color-accent);
	}
}

.dice-actions__copy.ui-button {
	min-width: var(--dice-copy-width, var(--dice-default-copy-width, 2rem));
	border-inline-start: 1px solid var(--color-border-muted);
	border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
	background: var(--color-panel);
	color: var(--color-muted);

	&:hover,
	&:focus-visible {
		background: var(--color-panel-soft);
		color: var(--color-text);
	}

	&.is-copied { color: var(--color-cyan); }
	&.is-error { color: #ffad9a; }
}

.dice-actions__icon {
	position: relative;
	flex: 0 0 0.95rem;
	height: 0.95rem;

	&::before,
	&::after {
		position: absolute;
		content: "";
	}

	&::before {
		inset: 0.04rem 0.23rem 0.22rem 0.05rem;
		border: solid currentColor;
		border-width: 1.5px 0 0 1.5px;
		border-start-start-radius: 0.15rem;
	}

	&::after {
		inset: 0.22rem 0.04rem 0.03rem 0.24rem;
		border: 1.5px solid currentColor;
		border-radius: 0.15rem;
	}
}

.is-copied .dice-actions__icon {
	&::before { display: none; }
	&::after {
		inset: 0.05rem 0.29rem 0.15rem 0.34rem;
		border-width: 0 2px 2px 0;
		border-radius: 0;
		transform: rotate(45deg);
	}
}

.is-error .dice-actions__icon {
	&::before { display: none; }
	&::after {
		inset: 0;
		border: 0;
		content: "!";
		font-weight: 850;
	}
}

.dice-actions__caption {
	display: grid;
	place-items: center;

	> span { grid-area: 1 / 1; }
	.is-hidden { visibility: hidden; }
}

.dice-actions__status {
	position: absolute;
	inset: calc(100% + 0.3rem) 0 auto auto;
	z-index: 3;
	padding: 0.25rem 0.45rem;
	border: 1px solid var(--color-border-muted);
	border-radius: var(--radius-sm);
	background: var(--color-tooltip);
	box-shadow: var(--shadow-panel);
	color: var(--color-text);
	font-size: 0.75rem;
	line-height: 1.2;
	pointer-events: none;
}

.dice-actions__status:not(.has-message),
.dice-actions--featured .dice-actions__status {
	width: 1px;
	height: 1px;
	padding: 0;
	border: 0;
	clip-path: inset(50%);
	overflow: hidden;
}

.dice-actions--featured {
	--dice-roll-width: 6rem;
	grid-template-columns: 1fr 1fr;
	border-color: var(--color-border-strong);

	.dice-actions__roll.ui-button {
		background: var(--color-accent);
		color: var(--color-on-accent);

		&:hover { background: #ffd56a; }
		&:focus-visible { outline-color: var(--color-on-accent); }
		&[aria-disabled="true"] { cursor: wait; }
	}

	.dice-actions__copy.ui-button {
		padding-inline: 0.75rem;
		border-inline-start-color: var(--color-border);
	}
}

@media (pointer: coarse), (max-width: 560px) {
	.dice-actions:not(.dice-actions--featured) {
		--dice-default-height: 2.45rem;
		--dice-default-copy-width: 2.35rem;
	}
}
</style>
