"""
Tool test 3 (Manim Community Edition): a 4 s explainer beat, "4 -> 6 servings",
using the real numbers from the RecipeFix result (1/2 cup flour -> 3/4 cup
gluten-free blend: x1.5). Brand: paper ground, ink, red pen, Instrument Serif.

  .venv/bin/manim -qh --fps 30 -r 1080,1920 scaling.py Scaling
"""
from pathlib import Path

import manimpango
from manim import (
    DOWN, LEFT, RIGHT, UP, Create, FadeIn, Line, ReplacementTransform, Scene,
    Text, VGroup, Write, config, smooth, there_and_back, rate_functions,
)

ROOT = Path(__file__).resolve().parents[5]
manimpango.register_font(str(ROOT / "packages/render/assets/fonts/InstrumentSerif-Regular.ttf"))

PAPER = "#F7F4ED"
INK = "#1F1A17"
PEN = "#A3492A"
SOFT = "#5E534B"
SERIF = "Instrument Serif"

config.background_color = PAPER


class Scaling(Scene):
    def construct(self):
        kicker = Text("SERVINGS", font="Inter", weight="BOLD", color=PEN).scale(0.32)
        head = Text("4 → 6", font=SERIF, color=INK).scale(1.6)
        head_group = VGroup(kicker, head).arrange(DOWN, buff=0.25).to_edge(UP, buff=1.6)

        before = Text("½ cup all-purpose flour", font=SERIF, color=INK).scale(0.62)
        factor = Text("× 6/4 = × 1.5", font=SERIF, color=SOFT).scale(0.55)
        after = Text("¾ cup gluten-free flour blend", font=SERIF, slant="ITALIC", color=PEN).scale(0.62)
        col = VGroup(before, factor, after).arrange(DOWN, buff=0.7).next_to(head_group, DOWN, buff=1.4)

        self.play(FadeIn(head_group, shift=UP * 0.2), run_time=0.6, rate_func=rate_functions.ease_out_expo)
        self.play(Write(before), run_time=0.6)
        strike = Line(before.get_left() + LEFT * 0.05, before.get_right() + RIGHT * 0.05, color=PEN, stroke_width=6)
        self.play(Create(strike), FadeIn(factor, shift=DOWN * 0.15), run_time=0.6, rate_func=smooth)
        self.play(ReplacementTransform(before.copy(), after), run_time=0.9, rate_func=rate_functions.ease_in_out_cubic)
        self.wait(1.3)
