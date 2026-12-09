"""9:16 board from a 2:3 keyframe, the storyboards' own layout without labels: art full width on top, the bottom
fifth a blurred, darkened mirror of the floor.  python3 -I board916.py IN OUT WIDTH"""
import sys
from PIL import Image, ImageFilter, ImageEnhance
src, dst, W = sys.argv[1], sys.argv[2], int(sys.argv[3])
H = W * 16 // 9; AH = W * 3 // 2
art = Image.open(src).convert('RGB').resize((W, AH), Image.LANCZOS)
strip = art.crop((0, AH - AH // 13, W, AH)).transpose(Image.FLIP_TOP_BOTTOM).resize((W, H - AH)).filter(ImageFilter.GaussianBlur(W / 60))
strip = ImageEnhance.Brightness(strip).enhance(0.75)
out = Image.new('RGB', (W, H)); out.paste(art, (0, 0)); out.paste(strip, (0, AH))
out.save(dst)
