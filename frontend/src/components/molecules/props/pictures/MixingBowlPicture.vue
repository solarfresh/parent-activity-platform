<template>
  <!-- Mixing bowl: pink bowl, milk and egg, spoon and swirl. -->
  <g class="prop-picture-ink">
    <ellipse cx="100" cy="146" rx="72" ry="9" class="prop-picture-shadow" />
    <path class="bowl-spoon" d="M126 22 L104 74" fill="none" stroke="#b08968" stroke-width="11" />
    <ellipse cx="100" cy="72" rx="70" ry="20" fill="#fff3c4" />
    <path class="bowl-swirl" d="M64 70 Q84 56 100 70 Q118 84 138 68" fill="none" stroke="#f0b429" stroke-width="7" />
    <circle cx="100" cy="70" r="11" fill="#f7b733" />
    <path d="M30 72 Q38 138 100 142 Q162 138 170 72 Q100 94 30 72 Z" fill="#ff8fb5" />
    <path d="M48 104 Q100 120 152 104" fill="none" stroke="#e4577e" stroke-width="7" />
    <path d="M34 44 L46 34 L56 44 L56 74 L34 74 Z" fill="#ffffff" />
    <path d="M34 44 L56 44 L46 34 Z" fill="#7fd1e8" />
    <ellipse cx="160" cy="58" rx="13" ry="17" fill="#fffdf5" transform="rotate(14 160 58)" />
  </g>
</template>

<style scoped>
/* Stirring motion (R5): the spoon circles and the mixture swirls
   for as long as the bowl is on stage, as in the prototype. */
.bowl-spoon {
  transform-origin: 104px 74px;
  animation: bowl-stir 1.1s ease-in-out infinite;
}
.bowl-swirl {
  transform-origin: 100px 70px;
  animation: bowl-swirl 1.1s ease-in-out infinite;
}
@keyframes bowl-stir {
  0%,
  100% {
    transform: rotate(-16deg);
  }
  50% {
    transform: rotate(20deg);
  }
}
@keyframes bowl-swirl {
  0%,
  100% {
    transform: translateX(-5px) scaleX(0.94);
  }
  50% {
    transform: translateX(5px) scaleX(1.05);
  }
}
</style>
