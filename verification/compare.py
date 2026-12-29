"""Build side-by-side images from the captured browser screenshots.

Requires Pillow. Run from the project root with python3 verification/compare.py.
"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageStat

DIRECTORY = Path(__file__).resolve().parent
WIDTHS = (1440, 1366, 768, 390, 375, 1920)


def compare(width, state):
    original_width = width
    reference = Image.open(DIRECTORY / f"reference-{width}-{state}.jpg").convert("RGB")
    local = Image.open(DIRECTORY / f"local-{width}-{state}.jpg").convert("RGB")
    if reference.size != local.size:
        raise ValueError(f"Different screenshot sizes for {width} {state}")

    difference = ImageStat.Stat(ImageChops.difference(reference, local)).mean
    print(f"{width} {state}: mean RGB difference {sum(difference) / 3:.2f} / 255")

    if state == "rsvp" and width == 1440:
        box = (470, 175, 970, 725)
        reference, local = reference.crop(box), local.crop(box)
    elif width > 900:
        crop_width = 900 if state == "open" else 720
        left = (width - crop_width) // 2
        box = (left, 0, left + crop_width, reference.height)
        reference, local = reference.crop(box), local.crop(box)

    width, height = reference.size
    result = Image.new("RGB", (width * 2, height + 36), "white")
    result.paste(reference, (0, 36))
    result.paste(local, (width, 36))
    drawing = ImageDraw.Draw(result)
    drawing.text((12, 10), "Reference", fill="black")
    drawing.text((width + 12, 10), "Recreation", fill="black")
    result.save(DIRECTORY / f"comparison-{original_width}-{state}.jpg", quality=92)


if __name__ == "__main__":
    for width in WIDTHS:
        for state in ("cover", "open"):
            compare(width, state)
    for width in (1440, 390):
        compare(width, "rsvp")
