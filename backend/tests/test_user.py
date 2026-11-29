"""Tests for the authenticated current-user endpoint (GET /auth/user)."""

from datetime import UTC, datetime, timedelta

import jwt
import pytest
from httpx import AsyncClient

from app.core.config import settings


class TestCurrentUser:
    """Tests for GET /auth/user."""

    async def _register_and_login(
        self,
        client: AsyncClient,
        email: str = "current-user@example.com",
        first_name: str = "Current",
        last_name: str = "User",
        password: str = "SecurePass123!",
    ):
        await client.post(
            "/auth/register",
            json={
                "first_name": first_name,
                "last_name": last_name,
                "email": email,
                "password": password,
            },
        )
        response = await client.post(
            "/auth/login",
            data={"username": email, "password": password},
        )
        return response.json()["access_token"]

    @pytest.mark.asyncio
    async def test_authenticated_user_gets_own_profile(self, client: AsyncClient):
        """A valid token returns the authenticated user's profile."""
        token = await self._register_and_login(client)

        response = await client.get(
            "/auth/user",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "current-user@example.com"
        assert data["first_name"] == "Current"
        assert data["last_name"] == "User"
        assert data["username"] == "current-user"
        assert data["role"] == "member"
        assert data["is_active"] is True

    @pytest.mark.asyncio
    async def test_response_includes_user_id(self, client: AsyncClient):
        """The profile exposes the user's stable identifier."""
        token = await self._register_and_login(client)

        response = await client.get(
            "/auth/user",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        assert isinstance(response.json()["id"], int)

    @pytest.mark.asyncio
    async def test_sensitive_fields_not_exposed(self, client: AsyncClient):
        """Password hashes and tokens are never returned."""
        token = await self._register_and_login(client)

        response = await client.get(
            "/auth/user",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert "hash_password" not in data
        assert "password" not in data
        assert "access_token" not in data

    @pytest.mark.asyncio
    async def test_missing_token_returns_401(self, client: AsyncClient):
        """Anonymous requests are rejected."""
        response = await client.get("/auth/user")
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_invalid_token_returns_401(self, client: AsyncClient):
        """Malformed or incorrectly signed tokens are rejected."""
        response = await client.get(
            "/auth/user",
            headers={"Authorization": "Bearer invalidtoken123"},
        )
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_expired_token_returns_401(self, client: AsyncClient):
        """Expired tokens are rejected by the authentication dependency."""
        await self._register_and_login(client)

        expired_token = jwt.encode(
            {
                "sub": "current-user@example.com",
                "id": 1,
                "role": "member",
                "exp": datetime.now(UTC) - timedelta(minutes=1),
            },
            settings.SECRET_KEY,
            algorithm=settings.ALGORITHM,
        )

        response = await client.get(
            "/auth/user",
            headers={"Authorization": f"Bearer {expired_token}"},
        )
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_token_for_missing_account_returns_401(self, client: AsyncClient):
        """A token whose account no longer exists is rejected."""
        token = jwt.encode(
            {
                "sub": "deleted-user@example.com",
                "id": 999999,
                "role": "member",
                "exp": datetime.now(UTC) + timedelta(minutes=5),
            },
            settings.SECRET_KEY,
            algorithm=settings.ALGORITHM,
        )

        response = await client.get(
            "/auth/user",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_cannot_request_another_users_profile(self, client: AsyncClient):
        """Only the caller's profile is returned, even with another user's data supplied."""
        owner_token = await self._register_and_login(
            client,
            email="owner@example.com",
            first_name="Owner",
        )
        await self._register_and_login(
            client,
            email="other@example.com",
            first_name="Other",
        )

        response = await client.get(
            "/auth/user?user_id=2&id=2&email=other@example.com",
            headers={"Authorization": f"Bearer {owner_token}"},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "owner@example.com"
        assert data["first_name"] == "Owner"
