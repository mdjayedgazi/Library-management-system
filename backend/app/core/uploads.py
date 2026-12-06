"""Storage helpers for user-uploaded media.

Uploaded files are kept outside the package tree, under ``backend/uploads``, and
are served read-only by the static files mount configured in ``app.main``.
"""

from pathlib import Path

# ``app/core/uploads.py`` -> ``backend``
BACKEND_DIR = Path(__file__).resolve().parents[2]
UPLOAD_ROOT = BACKEND_DIR / "uploads"
PROFILE_IMAGE_DIR = UPLOAD_ROOT / "profile_images"

# Public URL prefix; the frontend turns this into an absolute URL.
PROFILE_IMAGES_URL_PREFIX = "/uploads/profile_images"

MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024

ALLOWED_IMAGE_CONTENT_TYPES = frozenset(
    {
        "image/jpeg",
        "image/png",
        "image/webp",
    }
)

_JPEG_SIGNATURE = b"\xff\xd8\xff"
_PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
_RIFF_SIGNATURE = b"RIFF"
_WEBP_SIGNATURE = b"WEBP"


def ensure_upload_dirs() -> None:
    """Create the upload directories if they do not exist yet."""
    PROFILE_IMAGE_DIR.mkdir(parents=True, exist_ok=True)


def detect_image_extension(data: bytes) -> str | None:
    """Return the file extension for a supported image, based on its bytes.

    The client-supplied filename and content type are never trusted, so the
    real type is inferred from the file header instead.
    """
    if data.startswith(_JPEG_SIGNATURE):
        return ".jpg"

    if data.startswith(_PNG_SIGNATURE):
        return ".png"

    if (
        len(data) >= 12
        and data[:4] == _RIFF_SIGNATURE
        and data[8:12] == _WEBP_SIGNATURE
    ):
        return ".webp"

    return None
