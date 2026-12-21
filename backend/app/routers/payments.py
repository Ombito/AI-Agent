import uuid
from decimal import Decimal
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models import Bot, MarketplaceTemplate, Payment, PesapalIPN, User

router = APIRouter(prefix="/api/v1/payments/pesapal", tags=["Pesapal Payments"])


def _base() -> str:
    return settings.pesapal_base_url.rstrip("/")


async def _token() -> str:
    if not settings.pesapal_consumer_key or not settings.pesapal_consumer_secret:
        raise HTTPException(status_code=503, detail="Pesapal is not configured. Add PESAPAL_CONSUMER_KEY and PESAPAL_CONSUMER_SECRET to the backend environment.")
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            f"{_base()}/api/Auth/RequestToken",
            json={"consumer_key": settings.pesapal_consumer_key, "consumer_secret": settings.pesapal_consumer_secret},
            headers={"Accept": "application/json", "Content-Type": "application/json"},
        )
    response.raise_for_status()
    data = response.json()
    if not data.get("token"):
        raise HTTPException(status_code=502, detail=f"Pesapal authentication failed: {data.get('message', 'No access token returned')}")
    return data["token"]


async def _ensure_ipn(db: Session, token: str) -> str:
    existing = db.get(PesapalIPN, "default")
    if existing:
        return existing.ipn_id
    if not settings.public_base_url:
        raise HTTPException(status_code=503, detail="Set PUBLIC_BASE_URL to the public HTTPS Render backend URL before starting Pesapal checkout.")
    ipn_url = f"{settings.public_base_url.rstrip('/')}/api/v1/payments/pesapal/ipn"
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            f"{_base()}/api/URLSetup/RegisterIPN",
            json={"url": ipn_url, "ipn_notification_type": "GET"},
            headers={"Authorization": f"Bearer {token}", "Accept": "application/json", "Content-Type": "application/json"},
        )
    response.raise_for_status()
    data = response.json()
    ipn_id = data.get("ipn_id")
    if not ipn_id:
        raise HTTPException(status_code=502, detail=f"Pesapal IPN registration failed: {data.get('message', 'No IPN ID returned')}")
    db.add(PesapalIPN(id="default", ipn_id=ipn_id, url=ipn_url))
    db.commit()
    return ipn_id


async def _query_status(order_tracking_id: str) -> dict:
    token = await _token()
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.get(
            f"{_base()}/api/Transactions/GetTransactionStatus",
            params={"orderTrackingId": order_tracking_id},
            headers={"Authorization": f"Bearer {token}", "Accept": "application/json"},
        )
    response.raise_for_status()
    return response.json()


def _fulfil_if_paid(db: Session, payment: Payment, status_data: dict) -> None:
    status_code = status_data.get("status_code")
    status_map = {1: "COMPLETED", 2: "FAILED", 3: "REVERSED"}
    if status_code in status_map:
        status = status_map[status_code]
    elif status_code == 0:
        error_message = str((status_data.get("error") or {}).get("message", "")).lower()
        status = "PENDING" if "pending" in error_message else "INVALID"
    else:
        status = str(status_data.get("payment_status_description", "PENDING")).upper()
    payment.status = status
    payment.payment_method = status_data.get("payment_method")
    payment.confirmation_code = status_data.get("confirmation_code")
    # Never fulfil unless Pesapal confirms completion and the paid amount/currency match our order.
    if status == "COMPLETED":
        try:
            paid_amount = Decimal(str(status_data.get("amount")))
            paid_currency = str(status_data.get("currency", payment.currency)).upper()
        except Exception:
            payment.status = "REVIEW"
            db.commit()
            return
        if paid_amount != Decimal(str(payment.amount)) or paid_currency != payment.currency.upper():
            payment.status = "REVIEW"
            db.commit()
            return
        if payment.marketplace_template_id:
            template = db.query(MarketplaceTemplate).filter(MarketplaceTemplate.id == payment.marketplace_template_id).first()
            already_installed = db.query(Bot).filter(
                Bot.user_id == payment.user_id,
                Bot.marketplace_template_id == payment.marketplace_template_id,
            ).first()
            if template and not already_installed:
                bot = Bot(
                    user_id=payment.user_id, name=template.name, description=template.description,
                    instructions=template.instructions, language="English", status="Draft",
                    welcome=template.welcome, marketplace_template_id=template.id,
                    marketplace_image_url=template.image_url,
                )
                db.add(bot)
                template.installs_count += 1
    elif status == "REVERSED" and payment.marketplace_template_id:
        installed_bot = db.query(Bot).filter(
            Bot.user_id == payment.user_id,
            Bot.marketplace_template_id == payment.marketplace_template_id,
        ).first()
        if installed_bot:
            installed_bot.status = "Paused"
    db.commit()


@router.post("/marketplace/{template_id}/checkout")
async def marketplace_checkout(template_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    template = db.query(MarketplaceTemplate).filter(MarketplaceTemplate.id == template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Marketplace bot not found")
    if float(template.price_amount or 0) <= 0:
        raise HTTPException(status_code=400, detail="This marketplace bot is free. Use the normal install action.")
    existing = db.query(Bot).filter(Bot.user_id == user.id, Bot.marketplace_template_id == template.id).first()
    if existing:
        raise HTTPException(status_code=409, detail="You already own this bot.")
    amount = Decimal(str(template.price_amount)).quantize(Decimal("0.01"))
    currency = str(template.currency or "KES").upper()
    reference = f"AF-{uuid.uuid4().hex[:20].upper()}"
    payment = Payment(
        user_id=user.id, marketplace_template_id=template.id,
        merchant_reference=reference, amount=amount, currency=currency, status="PENDING",
    )
    db.add(payment)
    db.commit()
    try:
        token = await _token()
        ipn_id = await _ensure_ipn(db, token)
        first_name = (user.name or "AgentFlow User").strip().split(" ")[0][:50]
        last_name = " ".join((user.name or "").strip().split(" ")[1:])[:50]
        billing_email = user.email if "pay.pesapal.com" in _base() else f"sandbox-{uuid.uuid4().hex[:10]}@example.com"
        order = {
            "id": reference,
            "currency": currency,
            "amount": float(amount),
            "description": f"AgentFlow: {template.name}"[:100],
            "callback_url": f"{settings.public_base_url.rstrip('/')}/api/v1/payments/pesapal/callback",
            "notification_id": ipn_id,
            "billing_address": {
                "email_address": billing_email,
                "phone_number": "",
                "country_code": "KE",
                "first_name": first_name,
                "last_name": last_name,
            },
        }
        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.post(
                f"{_base()}/api/Transactions/SubmitOrderRequest",
                json=order,
                headers={"Authorization": f"Bearer {token}", "Accept": "application/json", "Content-Type": "application/json"},
            )
        response.raise_for_status()
        result = response.json()
        if not result.get("redirect_url"):
            raise HTTPException(status_code=502, detail=f"Pesapal did not return a checkout URL: {result.get('message', 'Unknown error')}")
        payment.order_tracking_id = result.get("order_tracking_id")
        db.commit()
        return {"merchant_reference": reference, "order_tracking_id": payment.order_tracking_id, "redirect_url": result["redirect_url"], "status": "PENDING"}
    except HTTPException:
        raise
    except Exception as exc:
        payment.status = "INITIATION_FAILED"
        db.commit()
        raise HTTPException(status_code=502, detail=f"Unable to start Pesapal checkout: {str(exc)[:300]}")


async def _process_notification(order_tracking_id: str, merchant_reference: str, db: Session) -> str:
    payment = db.query(Payment).filter(Payment.merchant_reference == merchant_reference).first()
    if not payment:
        return "NOT_FOUND"
    if payment.status == "COMPLETED":
        return "COMPLETED"
    status_data = await _query_status(order_tracking_id)
    if payment.order_tracking_id and payment.order_tracking_id != order_tracking_id:
        return "REFERENCE_MISMATCH"
    payment.order_tracking_id = order_tracking_id
    _fulfil_if_paid(db, payment, status_data)
    return payment.status


@router.get("/ipn")
async def pesapal_ipn_get(OrderTrackingId: str, OrderMerchantReference: str, OrderNotificationType: str = "IPNCHANGE", db: Session = Depends(get_db)):
    status = await _process_notification(OrderTrackingId, OrderMerchantReference, db)
    return {"orderNotificationType": OrderNotificationType, "orderTrackingId": OrderTrackingId, "orderMerchantReference": OrderMerchantReference, "status": status}


@router.post("/ipn")
async def pesapal_ipn_post(request: Request, db: Session = Depends(get_db)):
    payload = await request.json()
    tracking = payload.get("OrderTrackingId") or payload.get("orderTrackingId")
    reference = payload.get("OrderMerchantReference") or payload.get("merchant_reference")
    notification_type = payload.get("OrderNotificationType", "IPNCHANGE")
    if not tracking or not reference:
        raise HTTPException(status_code=400, detail="Missing Pesapal transaction reference")
    status = await _process_notification(tracking, reference, db)
    return {"orderNotificationType": notification_type, "orderTrackingId": tracking, "orderMerchantReference": reference, "status": status}


@router.get("/callback")
async def pesapal_callback(OrderTrackingId: str, OrderMerchantReference: str, db: Session = Depends(get_db)):
    status = await _process_notification(OrderTrackingId, OrderMerchantReference, db)
    frontend = settings.client_origin.rstrip("/")
    query = urlencode({"payment": status.lower(), "reference": OrderMerchantReference})
    return RedirectResponse(url=f"{frontend}/marketplace?{query}", status_code=303)


@router.get("/status/{merchant_reference}")
def payment_status(merchant_reference: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    payment = db.query(Payment).filter(Payment.merchant_reference == merchant_reference, Payment.user_id == user.id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return {"merchant_reference": payment.merchant_reference, "status": payment.status, "amount": float(payment.amount), "currency": payment.currency, "marketplace_template_id": payment.marketplace_template_id}


@router.post("/verify/{merchant_reference}")
async def verify_payment(merchant_reference: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    payment = db.query(Payment).filter(Payment.merchant_reference == merchant_reference, Payment.user_id == user.id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    if payment.order_tracking_id and payment.status != "COMPLETED":
        status_data = await _query_status(payment.order_tracking_id)
        _fulfil_if_paid(db, payment, status_data)
    return {"merchant_reference": payment.merchant_reference, "status": payment.status, "amount": float(payment.amount), "currency": payment.currency}
