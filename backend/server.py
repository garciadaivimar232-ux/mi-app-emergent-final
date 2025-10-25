from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'gaming-center-secret-key-2025')
JWT_ALGORITHM = 'HS256'

security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ========== MODELS ==========

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: str
    role: str  # 'main_admin', 'admin', 'employee'
    is_approved: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    role: str = 'employee'

class UserLogin(BaseModel):
    email: str
    password: str

class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CategoryCreate(BaseModel):
    name: str
    description: Optional[str] = None

class Console(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category_id: str
    status: str = 'available'  # 'available', 'in_use', 'maintenance'
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ConsoleCreate(BaseModel):
    name: str
    category_id: str
    status: str = 'available'

class Price(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    category_id: str
    price_per_hour: float
    date: str  # YYYY-MM-DD
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PriceCreate(BaseModel):
    category_id: str
    price_per_hour: float
    date: str

class Booking(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    console_id: str
    user_id: str
    start_time: datetime
    duration_minutes: int
    end_time: datetime
    price: float
    status: str = 'active'  # 'active', 'completed', 'cancelled'
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BookingCreate(BaseModel):
    console_id: str
    duration_minutes: int

class BookingResponse(BaseModel):
    booking: Booking
    console: Console
    category: Category

class History(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    booking_id: str
    console_id: str
    console_name: str
    category_name: str
    user_id: str
    username: str
    start_time: datetime
    end_time: datetime
    duration_minutes: int
    price: float
    completed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EarningsResponse(BaseModel):
    daily_earnings: float
    total_earnings: float
    today_bookings: int
    total_bookings: int

# ========== AUTH HELPERS ==========

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({'id': payload['user_id']}, {'_id': 0})
        if not user:
            raise HTTPException(status_code=401, detail='Usuario no encontrado')
        if not user['is_approved']:
            raise HTTPException(status_code=403, detail='Usuario no aprobado')
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail='Token expirado')
    except Exception as e:
        raise HTTPException(status_code=401, detail='Token inválido')

# ========== AUTH ROUTES ==========

@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({'email': user_data.email}, {'_id': 0})
    if existing:
        raise HTTPException(status_code=400, detail='El email ya está registrado')
    
    # Check if this is the first user (will be main_admin)
    user_count = await db.users.count_documents({})
    
    hashed_pw = hash_password(user_data.password)
    user = User(
        username=user_data.username,
        email=user_data.email,
        role='main_admin' if user_count == 0 else user_data.role,
        is_approved=True if user_count == 0 else False
    )
    
    doc = user.model_dump()
    doc['password'] = hashed_pw
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    
    if user_count == 0:
        token = create_token(user.id, user.role)
        return {'message': 'Administrador principal creado', 'token': token, 'user': user}
    else:
        return {'message': 'Usuario creado, esperando aprobación'}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({'email': credentials.email}, {'_id': 0})
    if not user:
        raise HTTPException(status_code=401, detail='Credenciales inválidas')
    
    if not verify_password(credentials.password, user['password']):
        raise HTTPException(status_code=401, detail='Credenciales inválidas')
    
    if not user['is_approved']:
        raise HTTPException(status_code=403, detail='Usuario pendiente de aprobación')
    
    token = create_token(user['id'], user['role'])
    del user['password']
    return {'token': token, 'user': user}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

@api_router.get("/auth/pending-users")
async def get_pending_users(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['main_admin', 'admin']:
        raise HTTPException(status_code=403, detail='No autorizado')
    
    users = await db.users.find({'is_approved': False}, {'_id': 0, 'password': 0}).to_list(1000)
    return users

@api_router.post("/auth/approve-user/{user_id}")
async def approve_user(user_id: str, current_user: dict = Depends(get_current_user)):
    # Main admin can approve anyone, regular admin can only approve employees
    user_to_approve = await db.users.find_one({'id': user_id}, {'_id': 0})
    if not user_to_approve:
        raise HTTPException(status_code=404, detail='Usuario no encontrado')
    
    if current_user['role'] == 'admin' and user_to_approve['role'] == 'admin':
        raise HTTPException(status_code=403, detail='Solo el administrador principal puede aprobar administradores')
    
    if current_user['role'] not in ['main_admin', 'admin']:
        raise HTTPException(status_code=403, detail='No autorizado')
    
    await db.users.update_one({'id': user_id}, {'$set': {'is_approved': True}})
    return {'message': 'Usuario aprobado'}

# ========== CATEGORIES ROUTES ==========

@api_router.post("/categories", response_model=Category)
async def create_category(category: CategoryCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['main_admin', 'admin']:
        raise HTTPException(status_code=403, detail='No autorizado')
    
    cat_obj = Category(**category.model_dump())
    doc = cat_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.categories.insert_one(doc)
    return cat_obj

@api_router.get("/categories", response_model=List[Category])
async def get_categories(current_user: dict = Depends(get_current_user)):
    categories = await db.categories.find({}, {'_id': 0}).to_list(1000)
    for cat in categories:
        if isinstance(cat['created_at'], str):
            cat['created_at'] = datetime.fromisoformat(cat['created_at'])
    return categories

@api_router.put("/categories/{category_id}")
async def update_category(category_id: str, category: CategoryCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['main_admin', 'admin']:
        raise HTTPException(status_code=403, detail='No autorizado')
    
    result = await db.categories.update_one(
        {'id': category_id},
        {'$set': category.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail='Categoría no encontrada')
    return {'message': 'Categoría actualizada'}

@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['main_admin', 'admin']:
        raise HTTPException(status_code=403, detail='No autorizado')
    
    # Check if category has consoles
    console_count = await db.consoles.count_documents({'category_id': category_id})
    if console_count > 0:
        raise HTTPException(status_code=400, detail='No se puede eliminar una categoría con consolas')
    
    result = await db.categories.delete_one({'id': category_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail='Categoría no encontrada')
    return {'message': 'Categoría eliminada'}

# ========== CONSOLES ROUTES ==========

@api_router.post("/consoles", response_model=Console)
async def create_console(console: ConsoleCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['main_admin', 'admin']:
        raise HTTPException(status_code=403, detail='No autorizado')
    
    # Verify category exists
    category = await db.categories.find_one({'id': console.category_id}, {'_id': 0})
    if not category:
        raise HTTPException(status_code=404, detail='Categoría no encontrada')
    
    console_obj = Console(**console.model_dump())
    doc = console_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.consoles.insert_one(doc)
    return console_obj

@api_router.get("/consoles", response_model=List[Console])
async def get_consoles(current_user: dict = Depends(get_current_user)):
    consoles = await db.consoles.find({}, {'_id': 0}).to_list(1000)
    for console in consoles:
        if isinstance(console['created_at'], str):
            console['created_at'] = datetime.fromisoformat(console['created_at'])
    return consoles

@api_router.put("/consoles/{console_id}")
async def update_console(console_id: str, console: ConsoleCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['main_admin', 'admin']:
        raise HTTPException(status_code=403, detail='No autorizado')
    
    result = await db.consoles.update_one(
        {'id': console_id},
        {'$set': console.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail='Consola no encontrada')
    return {'message': 'Consola actualizada'}

@api_router.delete("/consoles/{console_id}")
async def delete_console(console_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['main_admin', 'admin']:
        raise HTTPException(status_code=403, detail='No autorizado')
    
    result = await db.consoles.delete_one({'id': console_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail='Consola no encontrada')
    return {'message': 'Consola eliminada'}

# ========== PRICES ROUTES ==========

@api_router.post("/prices", response_model=Price)
async def create_or_update_price(price: PriceCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['main_admin', 'admin']:
        raise HTTPException(status_code=403, detail='No autorizado')
    
    # Check if price exists for this category and date
    existing = await db.prices.find_one(
        {'category_id': price.category_id, 'date': price.date},
        {'_id': 0}
    )
    
    if existing:
        # Update existing price
        await db.prices.update_one(
            {'id': existing['id']},
            {'$set': {'price_per_hour': price.price_per_hour}}
        )
        existing['price_per_hour'] = price.price_per_hour
        if isinstance(existing['created_at'], str):
            existing['created_at'] = datetime.fromisoformat(existing['created_at'])
        return Price(**existing)
    else:
        # Create new price
        price_obj = Price(**price.model_dump())
        doc = price_obj.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        
        await db.prices.insert_one(doc)
        return price_obj

@api_router.get("/prices")
async def get_prices(date: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if date:
        query['date'] = date
    
    prices = await db.prices.find(query, {'_id': 0}).to_list(1000)
    for price in prices:
        if isinstance(price['created_at'], str):
            price['created_at'] = datetime.fromisoformat(price['created_at'])
    return prices

@api_router.get("/prices/category/{category_id}")
async def get_price_for_category(category_id: str, date: str, current_user: dict = Depends(get_current_user)):
    price = await db.prices.find_one(
        {'category_id': category_id, 'date': date},
        {'_id': 0}
    )
    if not price:
        raise HTTPException(status_code=404, detail='Precio no encontrado para esta fecha')
    
    if isinstance(price['created_at'], str):
        price['created_at'] = datetime.fromisoformat(price['created_at'])
    return price

# ========== BOOKINGS ROUTES ==========

@api_router.post("/bookings", response_model=BookingResponse)
async def create_booking(booking_data: BookingCreate, current_user: dict = Depends(get_current_user)):
    # Get console
    console = await db.consoles.find_one({'id': booking_data.console_id}, {'_id': 0})
    if not console:
        raise HTTPException(status_code=404, detail='Consola no encontrada')
    
    if console['status'] != 'available':
        raise HTTPException(status_code=400, detail='Consola no disponible')
    
    # Get category
    category = await db.categories.find_one({'id': console['category_id']}, {'_id': 0})
    if not category:
        raise HTTPException(status_code=404, detail='Categoría no encontrada')
    
    # Get price for today
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    price_doc = await db.prices.find_one(
        {'category_id': console['category_id'], 'date': today},
        {'_id': 0}
    )
    
    if not price_doc:
        raise HTTPException(status_code=404, detail='No hay precio configurado para hoy')
    
    # Calculate price
    price_per_hour = price_doc['price_per_hour']
    total_price = (booking_data.duration_minutes / 60) * price_per_hour
    
    # Create booking
    start_time = datetime.now(timezone.utc)
    end_time = start_time + timedelta(minutes=booking_data.duration_minutes)
    
    booking = Booking(
        console_id=booking_data.console_id,
        user_id=current_user['id'],
        start_time=start_time,
        duration_minutes=booking_data.duration_minutes,
        end_time=end_time,
        price=round(total_price, 2),
        status='active'
    )
    
    doc = booking.model_dump()
    doc['start_time'] = doc['start_time'].isoformat()
    doc['end_time'] = doc['end_time'].isoformat()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.bookings.insert_one(doc)
    
    # Update console status
    await db.consoles.update_one(
        {'id': booking_data.console_id},
        {'$set': {'status': 'in_use'}}
    )
    
    # Parse datetimes for response
    if isinstance(console['created_at'], str):
        console['created_at'] = datetime.fromisoformat(console['created_at'])
    if isinstance(category['created_at'], str):
        category['created_at'] = datetime.fromisoformat(category['created_at'])
    
    return BookingResponse(
        booking=booking,
        console=Console(**console),
        category=Category(**category)
    )

@api_router.get("/bookings/active")
async def get_active_bookings(current_user: dict = Depends(get_current_user)):
    bookings = await db.bookings.find({'status': 'active'}, {'_id': 0}).to_list(1000)
    
    result = []
    for booking in bookings:
        console = await db.consoles.find_one({'id': booking['console_id']}, {'_id': 0})
        category = await db.categories.find_one({'id': console['category_id']}, {'_id': 0})
        user = await db.users.find_one({'id': booking['user_id']}, {'_id': 0, 'password': 0})
        
        # Parse datetimes
        if isinstance(booking['start_time'], str):
            booking['start_time'] = datetime.fromisoformat(booking['start_time'])
        if isinstance(booking['end_time'], str):
            booking['end_time'] = datetime.fromisoformat(booking['end_time'])
        if isinstance(booking['created_at'], str):
            booking['created_at'] = datetime.fromisoformat(booking['created_at'])
        
        result.append({
            'booking': booking,
            'console': console,
            'category': category,
            'user': user
        })
    
    return result

@api_router.post("/bookings/{booking_id}/complete")
async def complete_booking(booking_id: str, current_user: dict = Depends(get_current_user)):
    booking = await db.bookings.find_one({'id': booking_id}, {'_id': 0})
    if not booking:
        raise HTTPException(status_code=404, detail='Reserva no encontrada')
    
    # Update booking status
    await db.bookings.update_one(
        {'id': booking_id},
        {'$set': {'status': 'completed'}}
    )
    
    # Update console status
    await db.consoles.update_one(
        {'id': booking['console_id']},
        {'$set': {'status': 'available'}}
    )
    
    # Create history record
    console = await db.consoles.find_one({'id': booking['console_id']}, {'_id': 0})
    category = await db.categories.find_one({'id': console['category_id']}, {'_id': 0})
    user = await db.users.find_one({'id': booking['user_id']}, {'_id': 0})
    
    history = History(
        booking_id=booking_id,
        console_id=booking['console_id'],
        console_name=console['name'],
        category_name=category['name'],
        user_id=booking['user_id'],
        username=user['username'],
        start_time=datetime.fromisoformat(booking['start_time']) if isinstance(booking['start_time'], str) else booking['start_time'],
        end_time=datetime.fromisoformat(booking['end_time']) if isinstance(booking['end_time'], str) else booking['end_time'],
        duration_minutes=booking['duration_minutes'],
        price=booking['price']
    )
    
    doc = history.model_dump()
    doc['start_time'] = doc['start_time'].isoformat()
    doc['end_time'] = doc['end_time'].isoformat()
    doc['completed_at'] = doc['completed_at'].isoformat()
    
    await db.history.insert_one(doc)
    
    return {'message': 'Reserva completada'}

@api_router.post("/bookings/{booking_id}/cancel")
async def cancel_booking(booking_id: str, current_user: dict = Depends(get_current_user)):
    booking = await db.bookings.find_one({'id': booking_id}, {'_id': 0})
    if not booking:
        raise HTTPException(status_code=404, detail='Reserva no encontrada')
    
    # Update booking status
    await db.bookings.update_one(
        {'id': booking_id},
        {'$set': {'status': 'cancelled'}}
    )
    
    # Update console status
    await db.consoles.update_one(
        {'id': booking['console_id']},
        {'$set': {'status': 'available'}}
    )
    
    return {'message': 'Reserva cancelada'}

# ========== HISTORY ROUTES ==========

@api_router.get("/history")
async def get_history(date: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if date:
        # Filter by date
        start_date = datetime.fromisoformat(f"{date}T00:00:00+00:00")
        end_date = datetime.fromisoformat(f"{date}T23:59:59+00:00")
        query['completed_at'] = {
            '$gte': start_date.isoformat(),
            '$lte': end_date.isoformat()
        }
    
    history = await db.history.find(query, {'_id': 0}).sort('completed_at', -1).to_list(1000)
    
    for item in history:
        if isinstance(item['start_time'], str):
            item['start_time'] = datetime.fromisoformat(item['start_time'])
        if isinstance(item['end_time'], str):
            item['end_time'] = datetime.fromisoformat(item['end_time'])
        if isinstance(item['completed_at'], str):
            item['completed_at'] = datetime.fromisoformat(item['completed_at'])
    
    return history

# ========== EARNINGS ROUTES ==========

@api_router.get("/stats/earnings", response_model=EarningsResponse)
async def get_earnings(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['main_admin', 'admin']:
        raise HTTPException(status_code=403, detail='No autorizado')
    
    # Get today's date range
    today = datetime.now(timezone.utc).date()
    start_of_day = datetime.combine(today, datetime.min.time()).replace(tzinfo=timezone.utc)
    end_of_day = datetime.combine(today, datetime.max.time()).replace(tzinfo=timezone.utc)
    
    # Daily earnings
    daily_history = await db.history.find({
        'completed_at': {
            '$gte': start_of_day.isoformat(),
            '$lte': end_of_day.isoformat()
        }
    }, {'_id': 0}).to_list(10000)
    
    daily_earnings = sum(item['price'] for item in daily_history)
    today_bookings = len(daily_history)
    
    # Total earnings
    all_history = await db.history.find({}, {'_id': 0}).to_list(10000)
    total_earnings = sum(item['price'] for item in all_history)
    total_bookings = len(all_history)
    
    return EarningsResponse(
        daily_earnings=round(daily_earnings, 2),
        total_earnings=round(total_earnings, 2),
        today_bookings=today_bookings,
        total_bookings=total_bookings
    )

@api_router.get("/")
async def root():
    return {"message": "Gaming Center API"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()