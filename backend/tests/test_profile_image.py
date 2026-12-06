"""Tests for the authenticated profile-image upload endpoint."""

import base64
from pathlib import Path

import pytest
from httpx import AsyncClient

from app.api.routers import auth as auth_router

# A 1x1 PNG; the endpoint validates the file signature, not the pixels.
TINY_PNG = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
)
# Header-only JPEG; enough to satisfy the signature check.
TINY_JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 32
TINY_WEBP = b"RIFF\x1a\x00\x00\x00WEBPVP8 " + b"\x00" * 16


class TestProfileImage:
    """Tests for POST /auth/profile-image."""

    async def _auth_headers(
        self,
        client: AsyncClient,
        email: str = "profile-image@example.com",
    ) -> dict[str, str]:
        await client.post(
            "/auth/register",
            json={
                "first_name": "Profile",
                "last_name": "Image",
                "email": email,
                "password": "SecurePass123!",
            },
        )
        response = await client.post(
            "/auth/login",
            data={"username": email, "password": "SecurePass123!"},
        )
        token = response.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    @pytest.fixture(autouse=True)
    def upload_dir(self, monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> Path:
        """Keep test uploads out of the real backend/uploads directory."""
        monkeypatch.setattr(auth_router, "PROFILE_IMAGE_DIR", tmp_path)
        return tmp_path

    @pytest.mark.asyncio
    async def test_upload_requires_authentication(self, client: AsyncClient):
        response = await client.post(
            "/auth/profile-image",
            files={"file": ("photo.png", TINY_PNG, "image/png")},
        )

        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_upload_png_updates_profile(
        self, client: AsyncClient, upload_dir: Path
    ):
        headers = await self._auth_headers(client)

        response = await client.post(
            "/auth/profile-image",
            headers=headers,
            files={"file": ("photo.png", TINY_PNG, "image/png")},
        )

        assert response.status_code == 200
        image_path = response.json()["profile_image"]
        assert image_path.startswith("/uploads/profile_images/")
        assert image_path.endswith(".png")

        stored = upload_dir / Path(image_path).name
        assert stored.read_bytes() == TINY_PNG

        profile = await client.get("/auth/user", headers=headers)
        assert profile.json()["profile_image"] == image_path

    @pytest.mark.asyncio
    async def test_original_filename_is_not_used(
        self, client: AsyncClient, upload_dir: Path
    ):
        headers = await self._auth_headers(client)

        response = await client.post(
            "/auth/profile-image",
            headers=headers,
            files={"file": ("../../../etc/passwd.png", TINY_PNG, "image/png")},
        )

        assert response.status_code == 200
        image_path = response.json()["profile_image"]
        assert "passwd" not in image_path
        assert ".." not in image_path
        assert len(list(upload_dir.iterdir())) == 1

    @pytest.mark.asyncio
    async def test_replacing_image_deletes_the_previous_file(
        self, client: AsyncClient, upload_dir: Path
    ):
        headers = await self._auth_headers(client)

        first = await client.post(
            "/auth/profile-image",
            headers=headers,
            files={"file": ("old.png", TINY_PNG, "image/png")},
        )
        second = await client.post(
            "/auth/profile-image",
            headers=headers,
            files={"file": ("new.jpg", TINY_JPEG, "image/jpeg")},
        )

        first_path = Path(first.json()["profile_image"])
        second_path = Path(second.json()["profile_image"])

        assert first_path != second_path
        assert second_path.suffix == ".jpg"
        assert not (upload_dir / first_path.name).exists()
        assert (upload_dir / second_path.name).exists()

    @pytest.mark.asyncio
    async def test_jpeg_and_webp_are_accepted(self, client: AsyncClient):
        headers = await self._auth_headers(client)

        for filename, content, content_type, suffix in (
            ("photo.jpg", TINY_JPEG, "image/jpeg", ".jpg"),
            ("photo.webp", TINY_WEBP, "image/webp", ".webp"),
        ):
            response = await client.post(
                "/auth/profile-image",
                headers=headers,
                files={"file": (filename, content, content_type)},
            )

            assert response.status_code == 200
            assert response.json()["profile_image"].endswith(suffix)

    @pytest.mark.asyncio
    async def test_unsupported_content_type_is_rejected(self, client: AsyncClient):
        headers = await self._auth_headers(client)

        response = await client.post(
            "/auth/profile-image",
            headers=headers,
            files={"file": ("photo.gif", b"GIF89a", "image/gif")},
        )

        assert response.status_code == 415

    @pytest.mark.asyncio
    async def test_fake_image_bytes_are_rejected(self, client: AsyncClient):
        headers = await self._auth_headers(client)

        response = await client.post(
            "/auth/profile-image",
            headers=headers,
            files={"file": ("photo.png", b"this is not a png", "image/png")},
        )

        assert response.status_code == 415

    @pytest.mark.asyncio
    async def test_oversized_image_is_rejected(self, client: AsyncClient):
        headers = await self._auth_headers(client)
        oversized = TINY_PNG + b"\x00" * (2 * 1024 * 1024)

        response = await client.post(
            "/auth/profile-image",
            headers=headers,
            files={"file": ("big.png", oversized, "image/png")},
        )

        assert response.status_code == 413

    @pytest.mark.asyncio
    async def test_empty_file_is_rejected(self, client: AsyncClient):
        headers = await self._auth_headers(client)

        response = await client.post(
            "/auth/profile-image",
            headers=headers,
            files={"file": ("empty.png", b"", "image/png")},
        )

        assert response.status_code == 400
