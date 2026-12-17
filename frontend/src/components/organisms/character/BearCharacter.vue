<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from "vue";
import type { CharacterEmits, CharacterProps, BearAction } from "@/interfaces/character";
/** Bear organism. Dedicated thick-outline SVG from the park prototype; same character contract as rabbit/mother. */
const props = withDefaults(defineProps<CharacterProps<BearAction>>(), { action: "idle", facing: "left" });
const emit = defineEmits<CharacterEmits<BearAction>>();
const ACTIONS: BearAction[] = ["idle","speaking","happy","waving","clapping","sitting","covering-ears","tired"];
const action = computed<BearAction>(() => ACTIONS.includes(props.action) ? props.action : "idle");
let timer: ReturnType<typeof setTimeout> | null = null;
watch(action, (next) => { if (timer) clearTimeout(timer); if (next === "idle" || next === "speaking" || next === "sitting" || next === "tired") return; timer = setTimeout(() => emit("action-done", next), 1200); });
onBeforeUnmount(() => { if (timer) clearTimeout(timer); });
</script>
<template>
<svg class="char" :class="[`is-${action}`, { 'faces-left': facing === 'left' }]" viewBox="0 0 200 260" role="img" aria-label="小熊" @click="emit('tap')">
<g stroke="#3d2c29" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<circle cx="58" cy="66" r="24" fill="#a9714b"/><circle cx="58" cy="66" r="11" fill="#e8c39a" stroke="none"/>
<circle cx="142" cy="66" r="24" fill="#a9714b"/><circle cx="142" cy="66" r="11" fill="#e8c39a" stroke="none"/>
<ellipse cx="68" cy="244" rx="26" ry="13" fill="#8a5a36"/><ellipse cx="132" cy="244" rx="26" ry="13" fill="#8a5a36"/>
<path d="M52 148 Q100 130 148 148 L154 228 Q100 246 46 228 Z" fill="#1b998b"/>
<ellipse cx="100" cy="196" rx="32" ry="30" fill="#e8f6f2" stroke-width="4"/>
<g fill="none"><path class="arm arm-left" d="M56 160 Q28 184 36 214" stroke="#3d2c29" stroke-width="19"/><path class="arm arm-left" d="M56 160 Q28 184 36 214" stroke="#a9714b" stroke-width="12"/>
<path class="arm arm-right" d="M144 160 Q172 184 164 214" stroke="#3d2c29" stroke-width="19"/><path class="arm arm-right" d="M144 160 Q172 184 164 214" stroke="#a9714b" stroke-width="12"/></g>
<circle cx="100" cy="106" r="50" fill="#b9835a"/><ellipse cx="100" cy="126" rx="24" ry="17" fill="#e8c39a"/>
<ellipse cx="100" cy="118" rx="9" ry="6.5" fill="#3d2c29" stroke="none"/>
<circle cx="62" cy="112" r="9" fill="#ffb3c2" opacity=".85" stroke="none"/><circle cx="138" cy="112" r="9" fill="#ffb3c2" opacity=".85" stroke="none"/>
<template v-if="action === 'happy'"><path d="M68 96 q10-10 20 0M112 96 q10-10 20 0" fill="none" stroke-width="5"/></template>
<template v-else><circle cx="78" cy="96" r="6" fill="#3d2c29" stroke="none"/><circle cx="122" cy="96" r="6" fill="#3d2c29" stroke="none"/></template>
<ellipse v-if="action === 'speaking'" class="mouth-speaking" cx="100" cy="136" rx="8" ry="10" fill="#8a4b5c" stroke-width="3"/>
<path v-else-if="action === 'tired'" d="M88 140 q12-8 24 0" fill="none" stroke-width="4"/>
<path v-else d="M88 132 q12 10 24 0" fill="none" stroke-width="4"/>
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
