import logging
from collections.abc import AsyncGenerator
from typing import Annotated

from fastapi import Depends
from sqlalchemy.engine import Connection, make_url
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncEngine, async_sessionmaker, create_async_engine
from sqlmodel import SQLModel
from sqlmodel.ext.asyncio.session import AsyncSession

from app.core.config import settings

logger = logging.getLogger(__name__)

engine: AsyncEngine = create_async_engine(
    settings.DATABASE_URL,
    echo=True,
)

async_session = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def get_db() -> AsyncGenerator[AsyncSession]:
    async with async_session() as db:
        yield db


db_Dependency = Annotated[
    AsyncSession,
    Depends(get_db),
]


def create_tables(connection: Connection) -> None:
    SQLModel.metadata.create_all(bind=connection)


def _log_connection_hint(error: OperationalError) -> None:
    """Log an actionable hint for Supabase connection failures.

    The hint never includes the password or the full connection string, and the
    original exception is always re-raised by the caller.
    """
    host = make_url(settings.DATABASE_URL).host or ""
    if "supabase" not in host:
        return

    message = str(error)
    if "password authentication failed" in message:
        logger.error(
            "Supabase pooler reached the project tenant but rejected the "
            "database credentials. The role name in the PostgreSQL error is "
            "the underlying 'postgres' role, not the pooler username, so the "
            "project reference and username format are correct. Re-copy the "
            "Session pooler connection string from Supabase Dashboard -> "
            "Connect and confirm the database password under Project Settings "
            "-> Database; the password in DATABASE_URL is being rejected."
        )
    elif "ENOTFOUND" in message or "ENOIDENTIFIER" in message:
        logger.error(
            "Supabase pooler could not resolve the project tenant. Copy the "
            "Session pooler host and the postgres.<PROJECT-REF> username from "
            "Supabase Dashboard -> Connect; do not derive the aws-<n> pooler "
            "host from the region."
        )
    elif "ECIRCUITBREAKER" in message:
        logger.error(
            "Supabase temporarily blocked new connections after repeated "
            "failed authentication attempts. Wait a few minutes, correct the "
            "database password in DATABASE_URL, then retry."
        )


async def create_db_and_tables() -> None:
    try:
        async with engine.begin() as connection:
            await connection.run_sync(create_tables)
    except OperationalError as error:
        _log_connection_hint(error)
        raise
