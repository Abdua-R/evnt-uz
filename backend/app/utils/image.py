"""
Image processing utilities for avatar handling

Avatar Size Guidelines:
- Storage: 512x512 px (optimal for retina displays)
- Thumbnail: 128x128 px (for lists, comments, search results)
- Max upload size: 5 MB (before compression)
- Output format: JPEG (quality 85%) or WebP
- Final file size: ~50-150 KB after compression
"""
import io
import base64
from PIL import Image
from typing import Tuple, Optional

# Avatar configuration
AVATAR_SIZES = {
    'full': 512,      # Full avatar (profile page, modal view)
    'medium': 256,    # Medium avatar (profile cards)
    'thumbnail': 128, # Thumbnail (search results, comments, lists)
}

MAX_UPLOAD_SIZE_MB = 5
MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024  # 5 MB
JPEG_QUALITY = 85
ALLOWED_FORMATS = {'JPEG', 'PNG', 'WEBP'}


def validate_image_size(file_size: int) -> bool:
    """Check if file size is within limits"""
    return file_size <= MAX_UPLOAD_SIZE_BYTES


def process_avatar(
    image_data: bytes,
    size: str = 'full'
) -> Tuple[bytes, str]:
    """
    Process and compress avatar image

    Args:
        image_data: Raw image bytes
        size: 'full' (512px), 'medium' (256px), or 'thumbnail' (128px)

    Returns:
        Tuple of (processed_image_bytes, mime_type)

    Raises:
        ValueError: If image is invalid or too large
    """
    if len(image_data) > MAX_UPLOAD_SIZE_BYTES:
        raise ValueError(f"Image size exceeds {MAX_UPLOAD_SIZE_MB} MB limit")

    try:
        # Open image
        img = Image.open(io.BytesIO(image_data))

        # Validate format
        if img.format not in ALLOWED_FORMATS:
            raise ValueError(f"Unsupported image format. Allowed: {', '.join(ALLOWED_FORMATS)}")

        # Convert to RGB if necessary (for PNG with transparency)
        if img.mode in ('RGBA', 'P'):
            # Create white background
            background = Image.new('RGB', img.size, (255, 255, 255))
            if img.mode == 'P':
                img = img.convert('RGBA')
            background.paste(img, mask=img.split()[-1] if img.mode == 'RGBA' else None)
            img = background
        elif img.mode != 'RGB':
            img = img.convert('RGB')

        # Get target size
        target_size = AVATAR_SIZES.get(size, AVATAR_SIZES['full'])

        # Crop to square (center crop)
        img = crop_to_square(img)

        # Resize
        img = img.resize((target_size, target_size), Image.Resampling.LANCZOS)

        # Save to bytes
        output = io.BytesIO()
        img.save(output, format='JPEG', quality=JPEG_QUALITY, optimize=True)
        output.seek(0)

        return output.getvalue(), 'image/jpeg'

    except Exception as e:
        raise ValueError(f"Failed to process image: {str(e)}")


def crop_to_square(img: Image.Image) -> Image.Image:
    """Crop image to square (center crop)"""
    width, height = img.size

    if width == height:
        return img

    # Determine crop box
    if width > height:
        # Landscape - crop sides
        left = (width - height) // 2
        top = 0
        right = left + height
        bottom = height
    else:
        # Portrait - crop top/bottom
        left = 0
        top = (height - width) // 2
        right = width
        bottom = top + width

    return img.crop((left, top, right, bottom))


def image_to_base64(image_data: bytes, mime_type: str = 'image/jpeg') -> str:
    """Convert image bytes to base64 data URL"""
    b64 = base64.b64encode(image_data).decode('utf-8')
    return f"data:{mime_type};base64,{b64}"


def base64_to_image(data_url: str) -> bytes:
    """Convert base64 data URL to image bytes"""
    if ',' in data_url:
        # Remove data URL prefix
        data_url = data_url.split(',', 1)[1]
    return base64.b64decode(data_url)


def generate_avatar_variants(image_data: bytes) -> dict:
    """
    Generate all avatar size variants

    Returns:
        Dict with 'full', 'medium', 'thumbnail' base64 data URLs
    """
    variants = {}

    for size_name in AVATAR_SIZES.keys():
        processed, mime_type = process_avatar(image_data, size_name)
        variants[size_name] = image_to_base64(processed, mime_type)

    return variants
