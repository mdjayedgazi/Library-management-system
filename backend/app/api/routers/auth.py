from pathlib import Path
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlmodel import select
from starlette.concurrency import run_in_threadpool

from app.core.database import db_Dependency
from app.core.security import (
    create_access_token,
    get_password_hash,
    verify_password,
)
from app.core.uploads import (
    ALLOWED_IMAGE_CONTENT_TYPES,
    MAX_PROFILE_IMAGE_BYTES,
    PROFILE_IMAGE_DIR,
    PROFILE_IMAGES_URL_PREFIX,
    detect_image_extension,
    ensure_upload_dirs,
)
from app.dependencies.auth import user_dependency
from app.models.user import Role, User
from app.schemas.auth import Token, UserCreate
from app.schemas.user import PasswordUpdate, UpdateUser, UserResponse

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register_user(
    new_user: UserCreate,
    db: db_Dependency,
):
    email = new_user.email.strip().lower()

    statement = select(User).where(User.email == email)
    existing_user = (await db.exec(statement)).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    # Generate a username from the email local part for backward compatibility
    username = email.split("@")[0]

    user = User(
        first_name=new_user.first_name,
        last_name=new_user.last_name,
        email=email,
        username=username,
        hash_password=get_password_hash(new_user.password),
        role=Role.MEMBER,
    )

    db.add(user)

    try:
        await db.commit()
        await db.refresh(user)
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        ) from exc

    return user


@router.post("/login", response_model=Token)
async def login_user(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: db_Dependency,
):
    """Authenticate with either an email address or a username.

    OAuth2PasswordRequestForm uses the field name ``username`` per the OAuth2
    spec. The value may be the user's email address or the username generated
    at registration; both identify the same account.
    """
    identifier = form_data.username.strip().lower()

    # Prefer the email match so existing email-based clients keep working.
    statement = select(User).where(User.email == identifier)
    user = (await db.exec(statement)).first()

    if user is None:
        statement = select(User).where(func.lower(User.username) == identifier)
        user = (await db.exec(statement)).first()

    if user is None or not verify_password(
        form_data.password,
        user.hash_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email, username, or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(
        email=user.email,
        user_id=user.id,
        role=user.role.value,
    )

    return {
        "access_token": token,
        "token_type": "bearer",
    }


@router.get("/user", response_model=UserResponse)
async def get_user_details(
    current_user: user_dependency,
):
    """Return the profile of the currently authenticated user."""
    return current_user


@router.patch("/edituser", response_model=UserResponse)
async def update_user(
    current_user: user_dependency,
    update_data: UpdateUser,
    db: db_Dependency,
):
    data = update_data.model_dump(exclude_unset=True)

    # Lowercase email before updating to maintain consistency
    if "email" in data and data["email"] is not None:
        data["email"] = data["email"].lower()

    for key, value in data.items():
        setattr(current_user, key, value)

    db.add(current_user)

    try:
        await db.commit()
        await db.refresh(current_user)
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already exists",
        ) from exc

    return current_user


@router.patch("/changepassword")
async def update_password(
    current_user: user_dependency,
    update_pass: PasswordUpdate,
    db: db_Dependency,
):
    if not verify_password(
        update_pass.current_password,
        current_user.hash_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Current password is incorrect",
        )

    current_user.hash_password = get_password_hash(update_pass.new_password)

    db.add(current_user)

    await db.commit()

    return {
        "message": "Password updated successfully",
    }


@router.post("/profile-image", response_model=UserResponse)
async def upload_profile_image(
    current_user: user_dependency,
    db: db_Dependency,
    file: Annotated[UploadFile, File()],
):
    """Replace the authenticated user's profile image.

    The upload is validated by its declared content type, its size, and its
    actual file signature. Files are stored under a random name so the
    original filename is never used or trusted.
    """
    if file.content_type not in ALLOWED_IMAGE_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Profile image must be a JPG, PNG, or WebP file",
        )

    data = await file.read(MAX_PROFILE_IMAGE_BYTES + 1)

    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded file was empty",
        )

    if len(data) > MAX_PROFILE_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Profile image must be 2 MB or smaller",
        )

    extension = detect_image_extension(data)

    if extension is None:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="The file is not a valid JPG, PNG, or WebP image",
        )

    await run_in_threadpool(ensure_upload_dirs)

    filename = f"{current_user.id}-{uuid4().hex}{extension}"
    destination = PROFILE_IMAGE_DIR / filename

    # ``uuid4`` keeps names unique, so this write cannot collide with an
    # existing upload. The thread pool avoids blocking the event loop.
    await run_in_threadpool(destination.write_bytes, data)

    previous_image = current_user.profile_image

    current_user.profile_image = f"{PROFILE_IMAGES_URL_PREFIX}/{filename}"
    db.add(current_user)

    try:
        await db.commit()
        await db.refresh(current_user)
    except Exception:
        await db.rollback()
        await run_in_threadpool(destination.unlink, True)
        raise

    if previous_image:
        previous_path = Path(previous_image)
        # Only delete files we created inside the upload directory.
        if previous_path.parent == Path(PROFILE_IMAGES_URL_PREFIX):
            await run_in_threadpool(
                (PROFILE_IMAGE_DIR / previous_path.name).unlink,
                True,
            )

    return current_user
