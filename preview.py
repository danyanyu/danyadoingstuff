import os
import base64
from io import BytesIO
from PIL import Image
from moviepy.editor import *

FOLDER = "./previews"
INPUT = "./resources"
THUMB_WIDTH = 20  # ширина миниатюры в пикселях (оптимально для blur)
QUALITY = 25      # качество сжатия WebP (1-100)

valid_exts = ('.png', '.jpg', '.jpeg', '.webp', ".mp4")
output_lines = []

def make_thumb(img: Image.Image):
    orig_w, orig_h = img.size

    if img.mode in ("RGBA", "P"):
        img = img.convert("RGB")        
    # Считаем пропорциональную высоту для миниатюры
    thumb_h = max(1, round(orig_h * (THUMB_WIDTH / orig_w)))
    thumb = img.resize((THUMB_WIDTH, thumb_h), resample=Image.LANCZOS)
    
    buffer = BytesIO()
    thumb.save(buffer, format="WEBP", quality=QUALITY)
    b64_str = base64.b64encode(buffer.getvalue()).decode("utf-8")
    
    html_snippet = f"""<figure class="photo-card">
<div class="photo-frame">
    <img class="Image lazy-blur"
            src="data:image/webp;base64,{b64_str}"
            data-src="./resources/{filename}"
            width="{orig_w}" height="{orig_h}"/>
</div>
<figcaption class="photo-caption"></figcaption>
</figure>"""
    output_lines.append(html_snippet)


for filename in sorted(os.listdir(INPUT)):
    if not filename.lower().endswith(valid_exts):
        continue

    filepath = os.path.join(INPUT, filename)

    if filename.lower().endswith(".mp4"):
        clip = VideoFileClip(filepath)
        frame = clip.get_frame(0)
        make_thumb(Image.fromarray(frame))
    else:    
        with Image.open(filepath) as img:
            make_thumb(img)

# Записываем результат в файл, чтобы удобно было копировать
with open("snippets.html", "w", encoding="utf-8") as f:
    f.write("\n\n".join(output_lines))

print(f"Готово! Сгенерировано карточек: {len(output_lines)}. Проверьте файл snippets.html")
#ffmpeg -i ./resources/video.mp4 -vframes 1 -vf "scale=20:-1" -c:v libwebp -quality 25 -f image2pipe - | base64 -w 0
