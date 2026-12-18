from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models import Subscription, User
from app.schemas import PlanInput, SubscriptionOut

router = APIRouter(prefix="/api/v1/billing", tags=["Billing"])
VALID_PLANS = {"Free", "Starter", "Pro", "Business"}


@router.get("", response_model=SubscriptionOut | None)
def get_subscription(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Subscription).filter(Subscription.user_id == user.id).first()


@router.patch("/plan", response_model=SubscriptionOut)
def select_plan(data: PlanInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    subscription = db.query(Subscription).filter(Subscription.user_id == user.id).first()
    if not subscription:
        subscription = Subscription(user_id=user.id, plan=data.plan, status="Preview")
        db.add(subscription)
    else:
        subscription.plan = data.plan
        subscription.status = "Preview"
    db.commit()
    db.refresh(subscription)
    return subscription
