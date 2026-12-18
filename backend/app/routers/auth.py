from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models import User, Subscription
from app.schemas import RegisterInput, LoginInput, AuthResponse, UserPublic
from app.security import hash_password, verify_password, create_access_token
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(data: RegisterInput, db: Session = Depends(get_db)):
    email = str(data.email).lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    user = User(name=data.name.strip(), email=email, password_hash=hash_password(data.password))
    try:
        db.add(user)
        db.flush()
        db.add(Subscription(user_id=user.id, plan="Starter", status="Preview"))
        db.commit()
        db.refresh(user)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="An account with this email already exists") from exc
    except Exception:
        db.rollback()
        raise
    return {"user": user, "token": create_access_token(user.id)}


@router.post("/login", response_model=AuthResponse)
def login(data: LoginInput, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == str(data.email).lower()).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email or password is incorrect")
    return {"user": user, "token": create_access_token(user.id)}


@router.get("/me", response_model=UserPublic)
def me(user: User = Depends(get_current_user)):
    return user


@router.get("/database-check")
def database_check(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Safe diagnostic to confirm which PostgreSQL database the API is using."""
    row = db.execute(text("SELECT current_database() AS database, current_schema() AS schema")).mappings().one()
    user_count = db.query(User).count()
    return {
        "database": row["database"],
        "schema": row["schema"],
        "users_table_count": user_count,
        "authenticated_user_exists": db.query(User).filter(User.id == user.id).first() is not None,
        "authenticated_email": user.email,
    }
