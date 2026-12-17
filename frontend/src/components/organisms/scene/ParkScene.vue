<script setup lang="ts">
import type { ParkSceneProps } from "@/interfaces/scene";
/** Park background: entrance arch, trees, ball wall and bench from the prototype, thick outlines. Presentation only. */
withDefaults(defineProps<ParkSceneProps>(), { mode: "garden" });
</script>
<template>
<svg class="park-scene" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><linearGradient id="park-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#aee7ff"/><stop offset="100%" stop-color="#e6f9d8"/></linearGradient></defs>
<rect width="800" height="500" fill="url(#park-sky)"/>
<g stroke="#3d2c29" stroke-width="5" stroke-linejoin="round"><circle cx="700" cy="78" r="38" fill="#ffd93b"/>
<path d="M70 104 a28 20 0 0 1 54-8 a22 17 0 0 1 20 26 h-82 a19 16 0 0 1 8-18Z" fill="#fffdf7"/>
<path d="M330 72 a24 17 0 0 1 46-7 a19 14 0 0 1 16 21 h-70 a16 14 0 0 1 8-14Z" fill="#fffdf7"/></g>
<path d="M0 322 Q220 264 440 314 T800 300 V500 H0 Z" fill="#a8dd8a" stroke="#3d2c29" stroke-width="5"/>
<path d="M0 392 Q260 356 520 386 T800 380 V500 H0 Z" fill="#79c25f" stroke="#3d2c29" stroke-width="5"/>
<g stroke="#3d2c29" stroke-width="6" stroke-linejoin="round">
<g><rect x="52" y="250" width="24" height="150" rx="10" fill="#8a5a36"/><circle cx="64" cy="190" r="72" fill="#4da65a"/><circle cx="14" cy="238" r="42" fill="#5cb86a"/><circle cx="116" cy="238" r="42" fill="#5cb86a"/><circle cx="42" cy="170" r="9" fill="#e4572e"/><circle cx="92" cy="210" r="9" fill="#e4572e"/></g>
<g><rect x="650" y="250" width="24" height="150" rx="10" fill="#8a5a36"/><circle cx="662" cy="190" r="72" fill="#4da65a"/><circle cx="612" cy="238" r="42" fill="#5cb86a"/><circle cx="714" cy="238" r="42" fill="#5cb86a"/><circle cx="640" cy="170" r="9" fill="#e4572e"/><circle cx="690" cy="210" r="9" fill="#ffd93b"/></g>
<rect x="238" y="150" width="30" height="250" rx="12" fill="#a9714b"/><rect x="532" y="150" width="30" height="250" rx="12" fill="#a9714b"/>
<path d="M214 168 Q400 58 586 168 L586 116 Q400 6 214 116 Z" fill="#1b998b"/>
<circle cx="400" cy="104" r="34" fill="#ffd93b"/><path d="M400 82 l7 14 15 2 -11 11 3 15 -14 -8 -14 8 3 -15 -11 -11 15 -2 Z" fill="#e4572e" stroke-width="4"/>
<rect x="690" y="210" width="96" height="190" rx="10" fill="#f0b48a"/><path d="M690 258 H786 M690 306 H786 M690 354 H786 M738 210 V258 M714 258 V306 M762 306 V354" fill="none" stroke-width="4"/><circle cx="738" cy="282" r="24" fill="none" stroke="#e4572e" stroke-width="7"/>
<g><rect x="92" y="386" width="14" height="52" fill="#7c4f2e"/><rect x="238" y="386" width="14" height="52" fill="#7c4f2e"/><rect x="82" y="404" width="180" height="20" rx="9" fill="#a9714b"/><rect x="82" y="434" width="180" height="20" rx="9" fill="#a9714b"/><rect x="104" y="454" width="16" height="34" fill="#7c4f2e"/><rect x="224" y="454" width="16" height="34" fill="#7c4f2e"/></g>
</g>
<g stroke="#3d2c29" stroke-width="3"><circle cx="310" cy="452" r="10" fill="#ef6f9c"/><circle cx="470" cy="466" r="10" fill="#ffd93b"/><circle cx="590" cy="448" r="10" fill="#fffdf7"/></g>
</svg>
</template>
<style scoped>.park-scene{position:absolute;inset:0;width:100%;height:100%;display:block}</style>
