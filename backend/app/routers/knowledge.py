from io import BytesIO
from pathlib import Path
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models import KnowledgeSource, User
from app.schemas import KnowledgeInput, KnowledgePatch, KnowledgeOut

router = APIRouter(prefix="/api/v1/knowledge", tags=["Knowledge"])
MAX_UPLOAD_BYTES = 12 * 1024 * 1024
ALLOWED_IMAGES = {"image/png", "image/jpeg", "image/webp", "image/gif"}
ALLOWED_DOCS = {".pdf", ".docx", ".txt", ".md", ".csv"}


@router.get("", response_model=list[KnowledgeOut])
def list_sources(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(KnowledgeSource).filter(KnowledgeSource.user_id == user.id).order_by(KnowledgeSource.updated_at.desc()).all()


def extract_text(filename: str, mime_type: str, raw: bytes) -> str:
    suffix = Path(filename).suffix.lower()
    if mime_type.startswith("image/"):
        return "Image attachment available to the AI assistant as visual knowledge."
    if suffix == ".pdf":
        try:
            from pypdf import PdfReader
            reader = PdfReader(BytesIO(raw))
            return "\n\n".join(page.extract_text() or "" for page in reader.pages)[:100000]
        except Exception as exc:
            raise HTTPException(status_code=400, detail="Could not read this PDF. Please upload a text-based PDF.") from exc
    if suffix == ".docx":
        try:
            from docx import Document
            doc = Document(BytesIO(raw))
            return "\n".join(paragraph.text for paragraph in doc.paragraphs)[:100000]
        except Exception as exc:
            raise HTTPException(status_code=400, detail="Could not read this Word document.") from exc
    if suffix in {".txt", ".md", ".csv"}:
        return raw.decode("utf-8-sig", errors="replace")[:100000]
    raise HTTPException(status_code=415, detail="Supported uploads: PDF, DOCX, TXT, MD, CSV, PNG, JPG, WEBP and GIF.")


@router.post("/upload", response_model=KnowledgeOut, status_code=status.HTTP_201_CREATED)
async def upload_source(
    title: str = Form(..., min_length=1, max_length=160),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    raw = await file.read(MAX_UPLOAD_BYTES + 1)
    if not raw:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Files must be 12 MB or smaller.")
    filename = (file.filename or "knowledge-upload").replace("\\", "/").split("/")[-1][:255]
    mime_type = (file.content_type or "application/octet-stream").lower()
    suffix = Path(filename).suffix.lower()
    if mime_type not in ALLOWED_IMAGES and suffix not in ALLOWED_DOCS:
        raise HTTPException(status_code=415, detail="Supported uploads: PDF, DOCX, TXT, MD, CSV, PNG, JPG, WEBP and GIF.")
    content = extract_text(filename, mime_type, raw)
    source = KnowledgeSource(user_id=user.id, title=title.strip(), content=content, file_name=filename, mime_type=mime_type, file_data=raw)
    db.add(source)
    db.commit()
    db.refresh(source)
    return source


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
