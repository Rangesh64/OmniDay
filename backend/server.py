from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import asyncio
import logging
import secrets
import json
import re
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal
from contextlib import asynccontextmanager

import bcrypt
import jwt as pyjwt
import resend
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from bson import ObjectId
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from motor.motor_asyncio import AsyncIOMotorClient
from starlette.middleware.cors import CORSMiddleware

from emergentintegrations.llm.chat import LlmChat, UserMessage
from holidays import INDIAN_HOLIDAYS_2026, TIMEZONES

# ============ Config ============
JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ["JWT_SECRET"]
EMERGENT_LLM_KEY = os.environ["EMERGENT_LLM_KEY"]
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")
CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "*").split(",")
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
FEEDBACK_TO_EMAIL = os.environ.get("FEEDBACK_TO_EMAIL", "rangeshmishra9@gmail.com")
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

# ============ Logging ============
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("reminder")


# ============ Auth helpers ============
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "access",
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["id"] = str(user["_id"])
        user.pop("_id", None)
        user.pop("password_hash", None)
        return user
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


def set_auth_cookie(response: Response, token: str):
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=60 * 60 * 24 * 7,
        path="/",
    )


# ============ Pydantic Models ============
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    name: str


CATEGORIES = ["birthday", "meeting", "travel", "goal", "task", "habit", "custom"]
RECURRENCE = ["none", "daily", "weekly", "monthly", "yearly"]


class EventCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    category: Literal["birthday", "meeting", "travel", "goal", "task", "habit", "custom"] = "custom"
    starts_at: str  # ISO datetime
    recurrence: Literal["none", "daily", "weekly", "monthly", "yearly"] = "none"
    remind_before_minutes: int = 60
    color: Optional[str] = None
    contact: Optional[str] = ""  # phone / WhatsApp number for share buttons


class EventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    starts_at: Optional[str] = None
    recurrence: Optional[str] = None
    remind_before_minutes: Optional[int] = None
    done: Optional[bool] = None
    contact: Optional[str] = None


class EventOut(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    title: str
    description: str = ""
    category: str
    starts_at: str
    recurrence: str
    remind_before_minutes: int
    done: bool = False
    created_at: str
    completions: List[str] = []  # For habits — ISO dates of completion
    contact: str = ""


class AIParseRequest(BaseModel):
    text: str


class TimezoneUpdate(BaseModel):
    timezone: str


class FeedbackRequest(BaseModel):
    message: str = Field(min_length=4, max_length=4000)
    reply_email: Optional[EmailStr] = None


class InviteRequest(BaseModel):
    friend_email: EmailStr
    birthday_iso: Optional[str] = None  # if user wants to share their own bday


# ============ App ============
@asynccontextmanager
async def lifespan(app: FastAPI):
    await db.users.create_index("email", unique=True)
    await db.events.create_index([("user_id", 1), ("starts_at", 1)])
    await db.notifications.create_index([("user_id", 1), ("fire_at", -1)])
    await db.notifications.create_index("dedupe_key", unique=True)
    await seed_admin()
    scheduler = AsyncIOScheduler()
    scheduler.add_job(reminder_tick, "interval", seconds=30, id="reminder_tick", max_instances=1)
    scheduler.start()
    app.state.scheduler = scheduler
    yield
    scheduler.shutdown(wait=False)
    client.close()


app = FastAPI(lifespan=lifespan)
api = APIRouter(prefix="/api")


async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@reminder.app")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@1234")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "email": admin_email,
            "name": "Admin",
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Seeded admin user: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}},
        )


# ============ Auth Routes ============
@api.post("/auth/register")
async def register(body: UserRegister, response: Response):
    email = body.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    doc = {
        "email": email,
        "name": body.name.strip(),
        "password_hash": hash_password(body.password),
        "role": "user",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.users.insert_one(doc)
    user_id = str(result.inserted_id)
    token = create_access_token(user_id, email)
    set_auth_cookie(response, token)
    return {"id": user_id, "email": email, "name": body.name, "token": token}


@api.post("/auth/login")
async def login(body: UserLogin, response: Response):
    email = body.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    user_id = str(user["_id"])
    token = create_access_token(user_id, email)
    set_auth_cookie(response, token)
    return {"id": user_id, "email": email, "name": user["name"], "token": token}


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api.get("/auth/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return UserOut(id=user["id"], email=user["email"], name=user["name"])


@api.get("/users/me/timezone")
async def get_my_timezone(user: dict = Depends(get_current_user)):
    full = await db.users.find_one({"_id": ObjectId(user["id"])})
    return {"timezone": (full or {}).get("timezone", "UTC")}


@api.patch("/users/me/timezone")
async def set_my_timezone(body: TimezoneUpdate, user: dict = Depends(get_current_user)):
    valid = {t["id"] for t in TIMEZONES}
    if body.timezone not in valid:
        raise HTTPException(status_code=400, detail="Unsupported timezone")
    await db.users.update_one(
        {"_id": ObjectId(user["id"])}, {"$set": {"timezone": body.timezone}}
    )
    return {"timezone": body.timezone}


@api.get("/timezones")
async def list_timezones():
    return TIMEZONES


@api.get("/holidays")
async def list_holidays(user: dict = Depends(get_current_user)):
    """Indian national holidays — virtual events (not in DB, read-only)."""
    out = []
    for h in INDIAN_HOLIDAYS_2026:
        out.append({
            "id": f"holiday-{h['date']}",
            "user_id": user["id"],
            "title": h["title"],
            "description": "Indian national holiday",
            "category": "holiday",
            "starts_at": f"{h['date']}T09:00:00+00:00",
            "recurrence": "yearly",
            "remind_before_minutes": 1440,
            "done": False,
            "completions": [],
            "is_holiday": True,
            "created_at": "",
        })
    return out


@api.post("/feedback")
async def submit_feedback(body: FeedbackRequest, user: dict = Depends(get_current_user)):
    reply = body.reply_email or user["email"]
    html = f"""
    <div style="font-family:Manrope,Arial,sans-serif;background:#09090b;color:#f4f4f5;padding:32px;border-radius:6px;">
      <p style="font-family:monospace;font-size:11px;letter-spacing:2px;color:#52525b;text-transform:uppercase;margin:0 0 8px;">OmniDay feedback</p>
      <h2 style="font-size:20px;margin:0 0 12px;color:#f4f4f5;">From {user.get('name', 'user')} &lt;{user['email']}&gt;</h2>
      <p style="color:#a1a1aa;white-space:pre-wrap;line-height:1.6;">{body.message}</p>
      <p style="font-family:monospace;color:#D94825;font-size:12px;margin-top:16px;">reply to: {reply}</p>
    </div>
    """
    result = await send_email(FEEDBACK_TO_EMAIL, f"OmniDay feedback from {user['email']}", html)
    await db.feedback.insert_one({
        "user_id": user["id"],
        "user_email": user["email"],
        "message": body.message,
        "reply_email": reply,
        "delivered": bool(result),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"ok": True, "delivered": bool(result), "to": FEEDBACK_TO_EMAIL}


@api.post("/invite")
async def invite_friend(body: InviteRequest, user: dict = Depends(get_current_user)):
    invite_link = f"{FRONTEND_URL}/signup?ref={user['id']}"
    bday_line = (
        f"<p style='color:#a1a1aa;'>Add my birthday: <strong style='color:#D94825;'>{body.birthday_iso}</strong></p>"
        if body.birthday_iso
        else ""
    )
    html = f"""
    <div style="font-family:Manrope,Arial,sans-serif;background:#09090b;color:#f4f4f5;padding:32px;border-radius:6px;">
      <p style="font-family:monospace;font-size:11px;letter-spacing:2px;color:#52525b;text-transform:uppercase;margin:0 0 8px;">OmniDay invite</p>
      <h2 style="font-size:22px;margin:0 0 12px;color:#f4f4f5;">{user.get('name','A friend')} invited you to OmniDay</h2>
      <p style="color:#a1a1aa;line-height:1.6;">Never forget a birthday, meeting, or habit again. OmniDay reminds you in plain English.</p>
      {bday_line}
      <p style="margin:24px 0;">
        <a href="{invite_link}" style="background:#D94825;color:#fff;padding:12px 20px;text-decoration:none;border-radius:4px;font-weight:600;">Join OmniDay</a>
      </p>
    </div>
    """
    result = await send_email(body.friend_email, f"{user.get('name','A friend')} invited you to OmniDay", html)
    await db.invites.insert_one({
        "from_user_id": user["id"],
        "to_email": body.friend_email.lower(),
        "birthday_iso": body.birthday_iso,
        "delivered": bool(result),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"ok": True, "delivered": bool(result)}


# ============ Events Routes ============
def event_to_out(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "user_id": doc["user_id"],
        "title": doc["title"],
        "description": doc.get("description", ""),
        "category": doc.get("category", "custom"),
        "starts_at": doc["starts_at"],
        "recurrence": doc.get("recurrence", "none"),
        "remind_before_minutes": doc.get("remind_before_minutes", 60),
        "done": doc.get("done", False),
        "created_at": doc.get("created_at", ""),
        "completions": doc.get("completions", []),
        "contact": doc.get("contact", ""),
    }


@api.post("/events", response_model=EventOut)
async def create_event(body: EventCreate, user: dict = Depends(get_current_user)):
    doc = {
        "user_id": user["id"],
        "title": body.title.strip(),
        "description": body.description or "",
        "category": body.category,
        "starts_at": body.starts_at,
        "recurrence": body.recurrence,
        "remind_before_minutes": body.remind_before_minutes,
        "done": False,
        "completions": [],
        "contact": (body.contact or "").strip(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.events.insert_one(doc)
    doc["_id"] = result.inserted_id
    return event_to_out(doc)


@api.get("/events", response_model=List[EventOut])
async def list_events(user: dict = Depends(get_current_user)):
    cursor = db.events.find({"user_id": user["id"]}).sort("starts_at", 1)
    docs = await cursor.to_list(length=500)
    return [event_to_out(d) for d in docs]


@api.patch("/events/{event_id}", response_model=EventOut)
async def update_event(event_id: str, body: EventUpdate, user: dict = Depends(get_current_user)):
    try:
        oid = ObjectId(event_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid id")
    update = {k: v for k, v in body.model_dump(exclude_none=True).items()}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.events.find_one_and_update(
        {"_id": oid, "user_id": user["id"]},
        {"$set": update},
        return_document=True,
    )
    if not result:
        raise HTTPException(status_code=404, detail="Event not found")
    return event_to_out(result)


@api.delete("/events/{event_id}")
async def delete_event(event_id: str, user: dict = Depends(get_current_user)):
    try:
        oid = ObjectId(event_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid id")
    res = await db.events.delete_one({"_id": oid, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"ok": True}


@api.post("/events/{event_id}/complete", response_model=EventOut)
async def complete_event(event_id: str, user: dict = Depends(get_current_user)):
    """For habits — log a completion for today. For tasks — mark as done."""
    try:
        oid = ObjectId(event_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid id")
    today = datetime.now(timezone.utc).date().isoformat()
    event = await db.events.find_one({"_id": oid, "user_id": user["id"]})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if event.get("category") == "habit" or event.get("recurrence") != "none":
        completions = set(event.get("completions", []))
        if today in completions:
            completions.discard(today)
        else:
            completions.add(today)
        await db.events.update_one({"_id": oid}, {"$set": {"completions": sorted(completions)}})
    else:
        await db.events.update_one({"_id": oid}, {"$set": {"done": not event.get("done", False)}})
    updated = await db.events.find_one({"_id": oid})
    return event_to_out(updated)


# ============ AI Parsing ============
SYSTEM_PROMPT = """You are an expert event/reminder parser. Extract structured event data from natural language.

Return ONLY valid JSON with these fields:
- title (string, concise)
- description (string, optional context)
- category (one of: birthday, meeting, travel, goal, task, habit, custom)
- starts_at (ISO 8601 datetime, use the current year if no year is given; pick a sensible time of day if none specified — default to 09:00 local)
- recurrence (one of: none, daily, weekly, monthly, yearly)
- remind_before_minutes (integer, default 60; for habits 0; for daily tasks 0; for birthdays 1440)

Rules:
- "Every day", "daily", "everyday" → recurrence: "daily", category: "habit" if it's a recurring action like drinking water, walking, etc.
- Birthdays → recurrence: "yearly", category: "birthday"
- Meetings → category: "meeting"
- Travel/flight/trip → category: "travel"
- Goal/target → category: "goal"
- Default to category "task" for one-off actions.
- Output JSON only. No prose, no markdown fences.
"""


@api.post("/ai/parse")
async def ai_parse(body: AIParseRequest, user: dict = Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%A, %B %d, %Y")
    system = f"{SYSTEM_PROMPT}\n\nToday is {today}. The user's timezone is UTC."
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"parse-{user['id']}-{secrets.token_hex(4)}",
        system_message=system,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")
    try:
        result = await chat.send_message(UserMessage(text=body.text))
    except Exception as e:
        logger.exception("AI parse failed")
        raise HTTPException(status_code=502, detail=f"AI parse failed: {e}")

    text = result if isinstance(result, str) else str(result)
    # Strip code fences if any
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.MULTILINE)
    # Find first JSON object
    m = re.search(r"\{[\s\S]*\}", cleaned)
    if not m:
        raise HTTPException(status_code=500, detail="AI returned non-JSON response")
    try:
        parsed = json.loads(m.group(0))
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"AI JSON parse error: {e}")

    # Normalize
    parsed.setdefault("description", "")
    parsed.setdefault("category", "custom")
    parsed.setdefault("recurrence", "none")
    parsed.setdefault("remind_before_minutes", 60)
    if parsed.get("category") not in CATEGORIES:
        parsed["category"] = "custom"
    if parsed.get("recurrence") not in RECURRENCE:
        parsed["recurrence"] = "none"
    return parsed


# ============ Health ============
@api.get("/")
async def root():
    return {"status": "ok", "app": "OmniDay", "email_enabled": bool(RESEND_API_KEY)}


# ============ Notifications ============
@api.get("/notifications")
async def list_notifications(user: dict = Depends(get_current_user)):
    cursor = db.notifications.find({"user_id": user["id"]}).sort("fire_at", -1).limit(100)
    docs = await cursor.to_list(length=100)
    return [
        {
            "id": str(d["_id"]),
            "title": d.get("title", ""),
            "body": d.get("body", ""),
            "fire_at": d.get("fire_at"),
            "read": d.get("read", False),
            "event_id": d.get("event_id"),
        }
        for d in docs
    ]


@api.post("/notifications/{nid}/read")
async def mark_read(nid: str, user: dict = Depends(get_current_user)):
    try:
        oid = ObjectId(nid)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid id")
    await db.notifications.update_one(
        {"_id": oid, "user_id": user["id"]}, {"$set": {"read": True}}
    )
    return {"ok": True}


@api.post("/notifications/read-all")
async def mark_all_read(user: dict = Depends(get_current_user)):
    await db.notifications.update_many({"user_id": user["id"]}, {"$set": {"read": True}})
    return {"ok": True}


# ============ Email helper ============
async def send_email(to: str, subject: str, html: str):
    if not RESEND_API_KEY:
        logger.info(f"[email disabled] would send to {to}: {subject}")
        return None
    try:
        params = {"from": SENDER_EMAIL, "to": [to], "subject": subject, "html": html}
        return await asyncio.to_thread(resend.Emails.send, params)
    except Exception as e:
        logger.error(f"Email send failed: {e}")
        return None


# ============ Reminder Scheduler ============
def _next_occurrence(starts_at_iso: str, recurrence: str, now: datetime) -> Optional[datetime]:
    try:
        base = datetime.fromisoformat(starts_at_iso.replace("Z", "+00:00"))
    except Exception:
        return None
    if base.tzinfo is None:
        base = base.replace(tzinfo=timezone.utc)
    if recurrence == "none":
        return base
    if recurrence == "daily":
        d = base
        while d < now - timedelta(minutes=2):
            d += timedelta(days=1)
        return d
    if recurrence == "weekly":
        d = base
        while d < now - timedelta(minutes=2):
            d += timedelta(days=7)
        return d
    if recurrence == "monthly":
        d = base
        while d < now - timedelta(minutes=2):
            month = d.month + 1
            year = d.year + (month - 1) // 12
            month = ((month - 1) % 12) + 1
            try:
                d = d.replace(year=year, month=month)
            except ValueError:
                d = d.replace(year=year, month=month, day=28)
        return d
    if recurrence == "yearly":
        d = base
        while d < now - timedelta(minutes=2):
            try:
                d = d.replace(year=d.year + 1)
            except ValueError:
                d = d.replace(year=d.year + 1, day=28)
        return d
    return base


async def reminder_tick():
    now = datetime.now(timezone.utc)
    horizon = now + timedelta(minutes=2)
    cursor = db.events.find(
        {"done": {"$ne": True}},
        {"_id": 1, "user_id": 1, "title": 1, "description": 1, "starts_at": 1,
         "recurrence": 1, "remind_before_minutes": 1},
    ).limit(1000)

    # Collect events that need firing
    to_fire = []
    user_ids = set()
    async for ev in cursor:
        occ = _next_occurrence(ev.get("starts_at", ""), ev.get("recurrence", "none"), now)
        if not occ:
            continue
        fire_at = occ - timedelta(minutes=int(ev.get("remind_before_minutes", 0) or 0))
        if not (now - timedelta(minutes=2) <= fire_at <= horizon):
            continue
        to_fire.append((ev, occ, fire_at))
        user_ids.add(ev["user_id"])

    if not to_fire:
        return

    # Batch-fetch users (no more N+1)
    users = {}
    async for u in db.users.find(
        {"_id": {"$in": [ObjectId(uid) for uid in user_ids]}},
        {"_id": 1, "email": 1},
    ):
        users[str(u["_id"])] = u

    for ev, occ, fire_at in to_fire:
        dedupe = f"{ev['_id']}:{occ.date().isoformat()}"
        try:
            await db.notifications.insert_one({
                "user_id": ev["user_id"],
                "event_id": str(ev["_id"]),
                "title": ev.get("title", "Reminder"),
                "body": ev.get("description", ""),
                "fire_at": fire_at.isoformat(),
                "occurs_at": occ.isoformat(),
                "read": False,
                "dedupe_key": dedupe,
                "created_at": now.isoformat(),
            })
        except Exception:
            continue
        user = users.get(ev["user_id"])
        if user and user.get("email"):
            html = f"""
            <div style="font-family:Manrope,Arial,sans-serif;background:#09090b;color:#f4f4f5;padding:32px;border-radius:6px;">
              <p style="font-family:monospace;font-size:11px;letter-spacing:2px;color:#52525b;text-transform:uppercase;margin:0 0 8px;">OmniDay reminder</p>
              <h2 style="font-size:24px;margin:0 0 16px;color:#f4f4f5;">{ev.get('title', '')}</h2>
              <p style="color:#a1a1aa;margin:0 0 16px;">{ev.get('description', '')}</p>
              <p style="font-family:monospace;color:#D94825;font-size:14px;">{occ.strftime('%A, %B %d · %H:%M UTC')}</p>
            </div>
            """
            await send_email(user["email"], f"⏰ {ev.get('title', 'Reminder')}", html)


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS if CORS_ORIGINS != ["*"] else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)
