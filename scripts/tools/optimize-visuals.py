from pathlib import Path
from PIL import Image

FOLDER = Path(__file__).resolve().parents[2] / 'assets/images/visuals'
OUTPUT_SIZE = 720
CONTENT_SIZE = 620
COLORS = 256

for path in sorted(FOLDER.glob('*.png')):
    with Image.open(path) as image:
        rgba = image.convert('RGBA')
        bounds = rgba.getbbox()
        if bounds is None:
            raise RuntimeError(f'{path.name} has no visible pixels')
        if bounds[0] <= 0 or bounds[1] <= 0 or bounds[2] >= rgba.width or bounds[3] >= rgba.height:
            raise RuntimeError(f'{path.name} touches the source frame edge: {bounds}')
        content = rgba.crop(bounds)
        scale = CONTENT_SIZE / max(content.width, content.height)
        content = content.resize((max(1, round(content.width * scale)), max(1, round(content.height * scale))), Image.Resampling.LANCZOS)
        canvas = Image.new('RGBA', (OUTPUT_SIZE, OUTPUT_SIZE), (0, 0, 0, 0))
        canvas.paste(content, ((OUTPUT_SIZE - content.width) // 2, (OUTPUT_SIZE - content.height) // 2), content)
        quantized = canvas.quantize(colors=COLORS, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
        quantized.save(path, optimize=True, compress_level=9)
        print(f'{path.name}: {content.width}x{content.height} centered on {OUTPUT_SIZE}x{OUTPUT_SIZE}, {path.stat().st_size // 1024}KB')
