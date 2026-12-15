import type { ScriptData } from "@/interfaces/flow";

/**
 * Example episode as player input (T24): the egg-tart / milk-custard
 * transformation story, as a forward segment list. Branching happens
 * only at the reveal (s06a normal / s06b transformation), decided by
 * the two recorded choices (`want`, `method`); both branches
 * converge at the recap (s07). The finished product is derived from
 * the choice record, so the four paths need no duplicated segments.
 *
 * This is design-stage exploration data hardcoded in the frontend.
 * It is not the script-generation format (T09); converting a
 * generated script into this shape is Backlog US-019.
 */
export const eggTartScript: ScriptData = {
  id: "egg-tart-transformation",
  title: "蛋塔奶酪變身",
  start: "s01",
  segments: [
    {
      id: "s01",
      type: "practice",
      speaker: "rabbit",
      prompt: "先暖身，跟我滑：媽",
      content: { word: "媽", symbols: ["ㄇ", "ㄚ"], picture: "🐰" },
      mode: "demo",
      next: "s02",
    },
    {
      id: "s02",
      type: "choice",
      speaker: "rabbit",
      prompt: "今天想做什麼點心？",
      recordAs: "want",
      options: [
        { id: "egg-tart", picture: "🥧", name: "蛋塔", next: "s03" },
        { id: "milk-custard", picture: "🍮", name: "奶酪", next: "s03" },
      ],
    },
    {
      id: "s03",
      type: "line",
      speaker: "rabbit",
      text: "好，我們先攪拌蛋液，慢慢攪喔。",
      action: "stirring",
      next: "s04",
    },
    {
      id: "s04",
      type: "choice",
      speaker: "rabbit",
      prompt: "攪好了！要怎麼變成點心呢？",
      recordAs: "method",
      options: [
        { id: "bake", picture: "🔥", name: "放進烤箱烤", next: "s05" },
        { id: "chill", picture: "🧊", name: "放進冰箱冰", next: "s05" },
      ],
    },
    {
      id: "s05",
      type: "choice",
      speaker: "rabbit",
      prompt: "先猜猜看，會變成什麼？",
      recordAs: "guess",
      options: [
        {
          id: "egg-tart",
          picture: "🥧",
          name: "蛋塔",
          next: [
            { when: { want: "egg-tart", method: "bake" }, next: "s06a" },
            { when: { want: "milk-custard", method: "chill" }, next: "s06a" },
            { next: "s06b" },
          ],
        },
        {
          id: "milk-custard",
          picture: "🍮",
          name: "奶酪",
          next: [
            { when: { want: "egg-tart", method: "bake" }, next: "s06a" },
            { when: { want: "milk-custard", method: "chill" }, next: "s06a" },
            { next: "s06b" },
          ],
        },
      ],
    },
    {
      id: "s06a",
      type: "reaction",
      speaker: "rabbit",
      text: "變——變——變——就是你想要的點心！",
      action: "happy",
      next: "s07",
    },
    {
      id: "s06b",
      type: "reaction",
      speaker: "rabbit",
      text: "變——變——變——咦？因為做法不一樣，它變身了！",
      action: "happy",
      next: "s07",
    },
    {
      id: "s07",
      type: "practice",
      speaker: "rabbit",
      prompt: "你選了做法，所以變成這個。跟我滑成品的字",
      content: { word: "塔", symbols: ["ㄊ", "ㄚˇ"], picture: "🥧" },
      mode: "demo",
      next: "s08",
    },
    {
      id: "s08",
      type: "choice",
      speaker: "rabbit",
      prompt: "要加什麼醬？",
      recordAs: "sauce",
      options: [
        { id: "strawberry", picture: "🍓", name: "草莓醬", next: "s09" },
        { id: "caramel", picture: "🍯", name: "焦糖醬", next: "s09" },
      ],
    },
    {
      id: "s09",
      type: "choice",
      speaker: "rabbit",
      prompt: "擺好盤，配什麼飲料？",
      recordAs: "drink",
      options: [
        { id: "milk", picture: "🥛", name: "牛奶", next: "s10" },
        { id: "juice", picture: "🧃", name: "果汁", next: "s10" },
      ],
    },
    {
      id: "s10",
      type: "practice",
      speaker: "rabbit",
      prompt: "最後挑戰，不示範，自己滑滑看：糖",
      content: { word: "糖", symbols: ["ㄊ", "ㄤˊ"], picture: "🍬" },
      mode: "challenge",
      next: "s11",
    },
    {
      id: "s11",
      type: "ending",
      speaker: "mother",
      text: "謝謝你做的點心，你選的做法讓它變成這樣，真好吃！",
      action: "eating",
    },
  ],
};
