# Library Management API

FastAPI + SQLModel (async) backend. See `app/main.py` for the application
entry point. Routers are registered without a global or version prefix, so the
paths below are the full externally exposed routes.

## Configuration

Settings are read from `backend/.env` (see `.env.example`) via
`app/core/config.py`:

| Variable | Required | Default |
|---|---|---|
| `DATABASE_URL` | yes | — |
| `SECRET_KEY` | yes | — |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | no | `60` |
| `ALGORITHM` | no | `HS256` |

Run locally from `backend/`:

```bash
uv run fastapi dev app/main.py
```

Interactive OpenAPI docs are served at `/docs`, `/redoc`, and `/openapi.json`.

## Authentication

Login uses the OAuth2 password flow (`application/x-www-form-urlencoded`).

```bash
curl -X POST "$API_BASE/auth/login" \
  -d 'username=user@example.com' -d 'password=your-password'
```

Protected routes expect the returned token in the header:

```
Authorization: Bearer <access_token>
```

## Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | — | Register a user |
| POST | `/auth/login` | — | Obtain a JWT |
| GET | `/auth/user` | Bearer | Get the authenticated user's profile |
| PATCH | `/auth/edituser` | Bearer | Update own profile |
| PATCH | `/auth/changepassword` | Bearer | Change own password |
| POST | `/auth/profile-image` | Bearer | Upload or replace own profile image |
| GET | `/books/all` | — | List books |
| GET | `/books/{book_id}` | — | Book detail |
| POST | `/books/reserve/{book_id}` | Bearer | Reserve a book |
| PUT | `/books/reserve/cancel/{reservation_id}` | Bearer | Cancel own reservation |
| GET | `/books/reservation/my` | Bearer | Own reservations |
| GET | `/books/issues/my` | Bearer | Own active checkouts |
| POST | `/admin/add_book` | Bearer (librarian) | Create book |
| PATCH | `/admin/update_book/{book_id}` | Bearer (librarian) | Update book |
| DELETE | `/admin/delete_book/{book_id}` | Bearer (librarian) | Delete book |
| POST | `/admin/issue_record` | Bearer (librarian) | Check out a book |
| PATCH | `/admin/return_book/{issue_id}` | Bearer (librarian) | Return a book |
| PATCH | `/admin/fine/pay/{issue_id}` | Bearer (librarian) | Mark a fine paid |

`$API_BASE` is the server's configurable base URL (for example the local dev
server `http://127.0.0.1:8000`). Route paths above are relative to it.

### `GET /auth/user`

Returns the profile of the user identified by the bearer token. There is no
user identifier in the path or query, so a caller can only ever retrieve their
own profile.

- **Auth:** required (`Authorization: Bearer <token>`)
- **Response model:** `UserResponse` (`id`, `first_name`, `last_name`,
  `username`, `email`, `role`, `is_active`, `phone_number`)
- **Errors:** `401` for a missing, invalid, or expired token, or when the
  account no longer exists.

```bash
curl "$API_BASE/auth/user" -H "Authorization: Bearer $TOKEN"
```

```json
{
  "id": 1,
  "first_name": "Jane",
  "last_name": "Doe",
  "username": "jane.doe",
  "email": "jane.doe@example.com",
  "role": "member",
  "is_active": true,
  "phone_number": null,
  "profile_image": null
}
```

Password hashes, access tokens, and other internal security fields are never
included in the response.

### `POST /auth/profile-image`

Uploads or replaces the authenticated user's profile photo.

- **Auth:** required (`Authorization: Bearer <token>`)
- **Body:** `multipart/form-data` with a single `file` field
- **Accepted:** JPG, PNG, or WebP, up to 2 MB (checked by declared content
  type, byte size, and the file's real signature)
- **Response model:** `UserResponse`, whose `profile_image` is a relative path
  such as `/uploads/profile_images/1-3f2a....jpg`
- **Serving:** files are served read-only from `/uploads/...`; the stored
  filename is random and never derived from the uploaded filename
- **Errors:** `400` empty file, `401` unauthenticated, `413` over 2 MB,
  `415` unsupported or invalid image

```bash
curl -X POST "$API_BASE/auth/profile-image" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@avatar.jpg;type=image/jpeg"
```
