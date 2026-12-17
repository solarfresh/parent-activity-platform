<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from "vue";
import type { CharacterEmits, CharacterProps, CatAction } from "@/interfaces/character";
/** Cat organism. Dedicated thick-outline SVG from the park prototype; same character contract as rabbit/mother. */
const props = withDefaults(defineProps<CharacterProps<CatAction>>(), { action: "idle", facing: "left" });
const emit = defineEmits<CharacterEmits<CatAction>>();
const ACTIONS: CatAction[] = ["idle","speaking","happy","waving","clapping","sitting","covering-ears","tired"];
const action = computed<CatAction>(() => ACTIONS.includes(props.action) ? props.action : "idle");
let timer: ReturnType<typeof setTimeout> | null = null;
watch(action, (next) => { if (timer) clearTimeout(timer); if (next === "idle" || next === "speaking" || next === "sitting" || next === "tired") return; timer = setTimeout(() => emit("action-done", next), 1200); });
onBeforeUnmount(() => { if (timer) clearTimeout(timer); });
</script>
<template>
<svg class="char" :class="[`is-${action}`, { 'faces-left': facing === 'left' }]" viewBox="0 0 200 260" role="img" aria-label="小貓" @click="emit('tap')">
<g stroke="#3d2c29" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<path d="M146 222 Q190 210 184 164" fill="none" stroke="#3d2c29" stroke-width="17"/><path d="M146 222 Q190 210 184 164" fill="none" stroke="#f59b3c" stroke-width="10"/>
<path d="M58 84 L50 34 L96 58 Z" fill="#f59b3c"/><path d="M64 72 L60 46 L84 60 Z" fill="#ffb3c2" stroke="none"/>
<path d="M142 84 L150 34 L104 58 Z" fill="#f59b3c"/><path d="M136 72 L140 46 L116 60 Z" fill="#ffb3c2" stroke="none"/>
<ellipse cx="72" cy="244" rx="23" ry="12" fill="#f59b3c"/><ellipse cx="128" cy="244" rx="23" ry="12" fill="#f59b3c"/>
<path d="M58 150 Q100 132 142 150 L148 226 Q100 244 52 226 Z" fill="#f2b705"/>
<path d="M70 186 H130 M68 208 H132" stroke="#e08a00" stroke-width="7"/>
<g fill="none"><path class="arm arm-left" d="M60 162 Q34 186 40 214" stroke="#3d2c29" stroke-width="16"/><path class="arm arm-left" d="M60 162 Q34 186 40 214" stroke="#f59b3c" stroke-width="10"/>
<path class="arm arm-right" d="M140 162 Q166 186 160 214" stroke="#3d2c29" stroke-width="16"/><path class="arm arm-right" d="M140 162 Q166 186 160 214" stroke="#f59b3c" stroke-width="10"/></g>
<circle cx="100" cy="110" r="46" fill="#f7a94b"/>
<path d="M84 70 v14 M100 66 v16 M116 70 v14" stroke="#d97e06" stroke-width="6"/>
<path d="M40 118 H66 M42 132 L66 126 M160 118 H134 M158 132 L134 126" stroke-width="3.6"/>
<circle cx="64" cy="122" r="9" fill="#ffb3c2" opacity=".85" stroke="none"/><circle cx="136" cy="122" r="9" fill="#ffb3c2" opacity=".85" stroke="none"/>
<template v-if="action === 'happy'"><path d="M68 104 q10-10 20 0M112 104 q10-10 20 0" fill="none" stroke-width="5"/></template>
<template v-else-if="action === 'tired'"><path d="M68 106 q10 7 20 0M112 106 q10 7 20 0" fill="none" stroke-width="5"/></template>
<template v-else><circle cx="78" cy="104" r="6" fill="#3d2c29" stroke="none"/><circle cx="122" cy="104" r="6" fill="#3d2c29" stroke="none"/></template>
<ellipse cx="100" cy="116" rx="6" ry="4.5" fill="#ef5d8f" stroke-width="3"/>
<ellipse v-if="action === 'speaking'" class="mouth-speaking" cx="100" cy="132" rx="8" ry="10" fill="#8a4b5c" stroke-width="3"/>
<path v-else-if="action === 'tired'" d="M88 136 q12-8 24 0" fill="none" stroke-width="4"/>
<path v-else d="M88 128 q12 10 24 0" fill="none" stroke-width="4"/>
</g></svg>
</template>
<style scoped>
.char{display:block;width:100%;height:auto;cursor:pointer;filter:drop-shadow(0 10px 10px rgba(61,44,41,.25));transform-origin:50% 100%}
.faces-left{transform:scaleX(-1)}
.is-idle{animation:idle var(--character-idle-duration) var(--character-action-easing) infinite}
.faces-left.is-idle{animation-name:idle-left}
.is-happy{animation:hop var(--character-action-duration) var(--character-action-easing)}
.is-sitting,.is-tired{transform:translateY(18px) scaleY(.88)}
.faces-left.is-sitting,.faces-left.is-tired{transform:scaleX(-1) translateY(18px) scaleY(.88)}
.mouth-speaking{transform-origin:100px 126px;animation:speak var(--character-speaking-duration) ease-in-out infinite alternate}
.arm{transform-box:fill-box}.arm-left{transform-origin:100% 0%}.arm-right{transform-origin:0% 0%}
.is-waving .arm-right{animation:wave var(--character-action-duration) var(--character-action-easing)}
.is-clapping .arm-left{transform:rotate(38deg)}.is-clapping .arm-right{transform:rotate(-38deg)}
.is-covering-ears .arm-left{transform:rotate(118deg)}.is-covering-ears .arm-right{transform:rotate(-118deg)}
@keyframes idle{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes idle-left{0%,100%{transform:scaleX(-1) translateY(0)}50%{transform:scaleX(-1) translateY(-4px)}}
@keyframes hop{0%,100%{transform:translateY(0)}35%{transform:translateY(-22px)}65%{transform:translateY(-10px)}}
@keyframes speak{from{transform:scaleY(.35)}to{transform:scaleY(1)}}
@keyframes wave{0%,100%{transform:rotate(0)}20%{transform:rotate(-118deg)}45%{transform:rotate(-92deg)}70%{transform:rotate(-118deg)}}
</style>
