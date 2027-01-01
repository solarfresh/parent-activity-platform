"""Contrast tests for the S4 hint lines (US-112 T02).

The 37 S4 hint lines, finalized in the design room (HINTS-37, each
"Mimi reads the symbol again and describes the glyph's shape"), now
live as dialogue catalog items — one per symbol, spoken by Mimi —
and each anchor card references its line from data.zhuyin.hint.
The hint items carry no recording yet; recordings land with the S4
tracker's T03, so these tests pin texts and references only.
"""

import json
from pathlib import Path

from django.test import SimpleTestCase

DATA_DIR = Path(__file__).resolve().parents[2] / "materials" / "data"

EXPECTED_HINTS = {
    "bee": "再聽一次。仔細看——斜斜往左下，下面平平往右，角角尖尖在左邊。",
    "binoculars": "再聽一次。仔細看——上面平平一條，左邊斜斜往下，再平平往右，往下彎去勾望遠鏡。",
    "bird": "再聽一次。仔細看——在小鳥身上溜滑梯：頭上平平過去，斜斜滑下來，彎到尾巴下面。",
    "bubble-tea": "再聽一次。仔細看——上面平平往右，左邊彎彎往下，像一支吸管插進珍珠奶茶。",
    "cactus": "再聽一次。仔細看——三條直直站著，中間最高，下面長長一條平的，像仙人掌舉起手。",
    "calendar": "再聽一次。仔細看——外面方方一個大框框，裡面斜斜一條，像日曆被框起來。",
    "cup": "再聽一次。仔細看——先直直往下一點點，再平平往右，彎出一個肚子。",
    "door": "再聽一次。仔細看——直直往下，平平往右，再直直往下，像一扇門。",
    "drum": "再聽一次。仔細看——斜斜往左下，再斜斜往右下，尖尖在左邊，像他舉著的兩支鼓棒。",
    "ears": "再聽一次。仔細看——左邊彎彎往下，右邊直直往下再平平往右，在兩隻耳朵中間。",
    "fishbowl": "再聽一次。仔細看——左邊直直往下，下面平平往右，右邊直直往上，是魚缸的框框。",
    "fishtail": "再聽一次。仔細看——從魚的身體斜斜爬上尾巴，再彎彎滑下來。",
    "goose": "再聽一次。仔細看——一條直直穿過平平一條，往上冒出來，下面彎大圈像鵝的肚子。",
    "grandma": "再聽一次。仔細看——先直直往下一點點，再平平往右，下面交叉像剪刀。",
    "hand": "再聽一次。仔細看——上面平平一條，下面兩條交叉，一條直、一條彎。",
    "helmet": "再聽一次。仔細看——上面平平一條，中間平平一條，左邊斜斜連著，右邊長長彎下去。",
    "knife": "再聽一次。仔細看——先直直往下一點點，再平平往右，右邊直直往下像一把刀，左邊彎一個大彎。",
    "moose": "再聽一次。仔細看——鹿角下先往下再往右，一條大彎斜斜過身體，右邊垂下來像一隻腳。",
    "muscle": "再聽一次。仔細看——左邊直直往下，斜斜往右上，右邊直直一條，像彎起來的手臂。",
    "nest": "再聽一次。仔細看——上面平平一條，中間直直往下一點，下面彎一個大圈，像鳥窩抱著蛋。",
    "penguin": "再聽一次。仔細看——斜斜往左下，再斜斜往右下，一筆彎成尖尖，像企鵝的嘴巴。",
    "praying": "再聽一次。仔細看——上面平平一條，左邊斜斜再平平，中間彎彎滑下來，右邊往下，像跪著兩隻腳拜拜。",
    "shoe": "再聽一次。仔細看——平平一條橫過去，左邊往下彎成鞋底，右邊短短一條指著鞋子。",
    "singing": "再聽一次。仔細看——兩條斜斜往左下，一上一下排排隊，中間直直往下站。",
    "snake": "再聽一次。仔細看——上面平平往右，右邊往下，再平平往左，彎彎往下像蛇的脖子。",
    "soccer": "再聽一次。仔細看——一條斜斜往下，穿過中間平平的一條，下面平平往右，最後翹起來，像踢球的腳。",
    "spilled-cup": "再聽一次。仔細看——上面平平往右，左邊直直往下，下面彎一彎再平平往右，像杯子倒下來躺著。",
    "sprout": "再聽一次。仔細看——上面分開兩條斜斜的，下面直直一條，像小芽長出兩片葉子。",
    "starfruit": "再聽一次。仔細看——平平一條橫過去，中間直直往下再彎往右，左邊斜斜往下。",
    "strawberry": "再聽一次。仔細看——上面平平長長一條，斜斜往下，再平平往右，斜斜滑到草莓尖尖。",
    "stretch": "再聽一次。仔細看——平平一條，斜斜往下，再斜斜往下，像一道閃電。",
    "thumbs-up": "再聽一次。仔細看——上面平平一條，中間直直往下，右邊短短往下勾回來，像大拇指比讚。",
    "toothbrush": "再聽一次。仔細看——只有一條，平平往右，像牙刷躺平平。",
    "turtle": "再聽一次。仔細看——兩條斜斜交叉，像烏龜肚子上的大叉叉。",
    "umbrella": "再聽一次。仔細看——斜斜往左下一長條，平平往右，右邊垂下一小段，像雨傘的邊。",
    "vacuum": "再聽一次。仔細看——上面平平一條，中間直直往下，像吸塵器站直直。",
    "waist": "再聽一次。仔細看——上面兩條斜斜的，一長一短，下面兩條平平的，右邊垂一小段，像手插腰。",
}


def load_seed():
    with open(DATA_DIR / "situations.json", encoding="utf-8") as handle:
        return json.load(handle)


class HintDialogueSeedTests(SimpleTestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.catalog = load_seed()["catalog"]
        cls.by_key = {item["key"]: item for item in cls.catalog}
        cls.hints = [item for item in cls.catalog
                     if item["key"].startswith("dialogue-mimi-hint-")]
        cls.cards = [item for item in cls.catalog
                     if "zhuyin" in (item.get("data") or {})]

    def test_hint_item_count(self):
        self.assertEqual(len(self.hints), 37)

    def test_every_card_references_its_own_hint(self):
        self.assertEqual(len(self.cards), 37)
        for card in self.cards:
            slug = card["key"].removeprefix("prop-zhuyin-card-")
            expected_key = f"dialogue-mimi-hint-{slug}"
            self.assertEqual(card["data"]["zhuyin"]["hint"], expected_key)
            item = self.by_key[expected_key]
            self.assertEqual(item["kind"], "dialogue")
            dialogue = item["data"]["dialogue"]
            self.assertEqual(dialogue["speaker"], "character-mimi")
            self.assertEqual(dialogue["text"], EXPECTED_HINTS[slug])
            self.assertEqual(item["name"], EXPECTED_HINTS[slug])

    def test_hint_items_carry_no_recording_yet(self):
        media_dir = DATA_DIR / "media"
        for item in self.hints:
            self.assertFalse((media_dir / item["key"]).exists(),
                             item["key"])
