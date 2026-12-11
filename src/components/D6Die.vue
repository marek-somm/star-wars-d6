<template>
	<div class="die" :class="{ 'die--wild': wild }"
		:style="{ '--land-x': landing[0], '--land-y': landing[1], '--delay': `${delay}ms` }">
		<div class="die__shadow"></div>
		<div class="die__flight" @animationstart.self="startToss">
			<div class="die__cube">
				<template v-for="angle in bevelAngles" :key="angle">
					<div class="die__edge die__edge--vertical" :style="{ '--angle': angle }"></div>
					<div class="die__edge die__edge--horizontal" :style="{ '--angle': angle }"></div>
					<div class="die__edge die__edge--depth" :style="{ '--angle': angle }"></div>
					<div class="die__corner die__corner--top" :style="{ '--angle': angle }"></div>
					<div class="die__corner die__corner--bottom" :style="{ '--angle': angle }"></div>
				</template>
				<div v-for="(face, index) in faces" :key="index" class="die__face"
					:class="{ 'die__face--top': index + 1 === value }" :style="{ '--face': face.rotation }">
					<span v-for="pip in face.pips" :key="pip" class="die__pip"
						:style="{ gridArea: pip }"></span>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { computed } from "vue";

const emit = defineEmits(["toss-start"]);
const props = defineProps({
	value: { type: Number, required: true },
	wild: Boolean,
	delay: { type: Number, default: 0 },
});

const bevelAngles = ["45deg", "135deg", "225deg", "315deg"];
const faces = [
	{ rotation: "rotateY(0deg)", landing: ["90deg", "0deg"], pips: ["center"] },
	{ rotation: "rotateY(90deg)", landing: ["90deg", "-90deg"], pips: ["top-left", "bottom-right"] },
	{ rotation: "rotateX(90deg)", landing: ["0deg", "0deg"], pips: ["top-left", "center", "bottom-right"] },
	{ rotation: "rotateX(-90deg)", landing: ["180deg", "0deg"], pips: ["top-left", "top-right", "bottom-left", "bottom-right"] },
	{ rotation: "rotateY(-90deg)", landing: ["90deg", "90deg"], pips: ["top-left", "top-right", "center", "bottom-left", "bottom-right"] },
	{ rotation: "rotateY(180deg)", landing: ["-90deg", "0deg"], pips: ["top-left", "top-right", "middle-left", "middle-right", "bottom-left", "bottom-right"] },
];

const landing = computed(() => faces[props.value - 1].landing);

function startToss(event) {
	const [flight] = event.currentTarget.getAnimations();
	if (flight) emit("toss-start", flight.effect.getComputedTiming().duration);
}
</script>

<style lang="scss" scoped>
.die {
	--size: clamp(2.5rem, 8vw, 3.45rem);
	--duration: 880ms;
	--heading: -24deg;
	--throw: 1.15rem;
	--spin-x: 720deg;
	--spin-y: -720deg;
	--face-light: #fbf3e2;
	--face-base: #d7c9ae;
	--face-side: #c4b393;
	--bevel-light: #e6d9bf;
	--pip-color: #302820;
	position: relative;
	display: grid;
	place-items: center;
	width: calc(var(--size) * 1.52);
	height: calc(var(--size) * 1.5);
	perspective: 340px;
}

.die:nth-child(even) {
	--heading: 22deg;
	--throw: -1rem;
	--spin-x: -720deg;
	--spin-y: 720deg;
	--duration: 1000ms;
}

.die:nth-child(3n) {
	--heading: -12deg;
	--spin-y: 360deg;
	--duration: 940ms;
}

.die--wild {
	--face-light: #b1ebe0;
	--face-base: #75bbae;
	--face-side: #529589;
	--bevel-light: #8bcdbf;
	--pip-color: #132d29;
}

.die__flight,
.die__cube {
	width: var(--size);
	height: var(--size);
	transform-style: preserve-3d;
}

.die__cube {
	--bevel: calc(var(--size) * 0.085);
	--overlap: 0.56px;
	--bevel-width: calc(var(--bevel) * 1.414214 + var(--overlap) * 2);
	--edge-depth: calc((var(--size) - var(--bevel)) * 0.707107 - 0.12px);
	--corner-depth: calc((var(--size) * 1.5 - var(--bevel) * 2) * 0.57735 - 0.12px);
	position: relative;
	transform: rotateX(-58deg) rotateY(var(--heading)) rotateX(var(--land-x)) rotateY(var(--land-y));
}

.die__face {
	position: absolute;
	inset: calc(var(--bevel) - var(--overlap));
	display: grid;
	grid-template-areas:
		"top-left . top-right"
		"middle-left center middle-right"
		"bottom-left . bottom-right";
	grid-template-columns: repeat(3, 1fr);
	grid-template-rows: repeat(3, 1fr);
	place-items: center;
	padding: 8%;
	background: linear-gradient(145deg, var(--face-base), var(--face-side));
	backface-visibility: hidden;
	transform: var(--face) translateZ(calc(var(--size) / 2));
}

.die__face--top {
	background: linear-gradient(145deg, var(--face-light), var(--bevel-light));
}

/* Bevel planes join the faces with a small overlap to cover subpixel seams. */
.die__edge,
.die__corner {
	position: absolute;
	inset: 0;
	margin: auto;
	width: var(--bevel-width);
	backface-visibility: hidden;
}

.die__edge {
	height: calc(var(--size) - var(--bevel) * 2 + var(--overlap) * 2);
	background: linear-gradient(90deg, var(--face-base), var(--bevel-light) 48%, var(--face-base));
}

.die__edge--vertical {
	transform: rotateY(var(--angle)) translateZ(var(--edge-depth));
}

.die__edge--horizontal {
	transform: rotateX(var(--angle)) translateZ(var(--edge-depth)) rotateZ(90deg);
}

.die__edge--depth {
	transform: rotateY(90deg) rotateX(var(--angle)) translateZ(var(--edge-depth)) rotateZ(90deg);
}

.die__corner {
	height: calc(var(--bevel) * 1.632993 + var(--overlap) * 2);
	background: var(--bevel-light);
}

.die__corner--top {
	clip-path: polygon(50% 0, 100% 75%, 0 75%);
	transform: rotateY(var(--angle)) rotateX(35.26439deg) translateZ(var(--corner-depth));
}

.die__corner--bottom {
	clip-path: polygon(0 25%, 100% 25%, 50% 100%);
	transform: rotateY(var(--angle)) rotateX(-35.26439deg) translateZ(var(--corner-depth));
}

.die__pip {
	width: 59%;
	aspect-ratio: 1;
	border-radius: 50%;
	background: var(--pip-color);
	box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.5), 0 0.5px rgba(255, 255, 255, 0.2);
}

.die__shadow {
	position: absolute;
	inset: auto 8% 8% 8%;
	height: 37%;
	border-radius: 50%;
	background: radial-gradient(ellipse, rgba(0, 0, 0, 0.84), transparent 69%);
}

@media (prefers-reduced-motion: no-preference) {
	.die {
		animation: appear var(--duration) linear var(--delay) both;
	}

	.die__flight {
		animation: toss var(--duration) ease-out var(--delay) both;
	}

	.die__cube {
		animation: tumble var(--duration) cubic-bezier(0.13, 0.45, 0.42, 1) var(--delay) both;
	}

	.die__shadow {
		animation: shadow var(--duration) ease-out var(--delay) both;
	}
}

@keyframes appear {
	0% { opacity: 0; }
	12%, 100% { opacity: 1; }
}

@keyframes toss {
	0% { transform: translate3d(calc(-1 * var(--throw)), -0.75rem, 0.75rem); }
	27% { transform: translate3d(calc(var(--throw) * 0.3), -1.6rem, 1.7rem); }
	58% { transform: translate3d(var(--throw), 0.12rem, 0); }
	75% { transform: translate3d(calc(var(--throw) * 0.35), -0.45rem, 0.45rem); }
	100% { transform: translate3d(0, 0, 0); }
}

@keyframes tumble {
	0% {
		transform: rotateX(-58deg) rotateY(var(--heading))
			rotateX(calc(var(--land-x) + var(--spin-x))) rotateY(calc(var(--land-y) + var(--spin-y)));
	}
	100% {
		transform: rotateX(-58deg) rotateY(var(--heading)) rotateX(var(--land-x)) rotateY(var(--land-y));
	}
}

@keyframes shadow {
	0%, 27% { transform: scale(0.7); opacity: 0.32; }
	58%, 100% { transform: scale(1); opacity: 1; }
	75% { transform: scale(0.88); opacity: 0.65; }
}
</style>
