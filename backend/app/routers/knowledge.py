from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models import KnowledgeSource, User
from app.schemas import KnowledgeInput, KnowledgePatch, KnowledgeOut

router = APIRouter(prefix="/api/v1/knowledge", tags=["Knowledge"])


@router.get("", response_model=list[KnowledgeOut])
def list_sources(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(KnowledgeSource).filter(KnowledgeSource.user_id == user.id).order_by(KnowledgeSource.updated_at.desc()).all()


@router.post("", response_model=KnowledgeOut, status_code=status.HTTP_201_CREATED)
def create_source(data: KnowledgeInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    payload = data.model_dump(exclude={"id"})
    source = KnowledgeSource(id=data.id, user_id=user.id, **payload) if data.id else KnowledgeSource(user_id=user.id, **payload)
    db.add(source)
    db.commit()
    db.refresh(source)
    return source


@router.patch("/{source_id}", response_model=KnowledgeOut)
def update_source(source_id: str, data: KnowledgePatch, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    source = db.query(KnowledgeSource).filter(KnowledgeSource.id == source_id, KnowledgeSource.user_id == user.id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Knowledge source not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(source, key, value)
    db.commit()
    db.refresh(source)
    return source


@router.delete("/{source_id}")
def delete_source(source_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    source = db.query(KnowledgeSource).filter(KnowledgeSource.id == source_id, KnowledgeSource.user_id == user.id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Knowledge source not found")
    db.delete(source)
    db.commit()
    return {"message": "Knowledge source deleted"}
