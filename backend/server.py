from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24 * 7

security = HTTPBearer()

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    created_at: str

class QuestionModel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: Literal['multiple_choice', 'short_answer']
    text: str
    options: Optional[List[str]] = None
    required: bool = True

class SurveyCreate(BaseModel):
    title: str
    description: str
    questions: List[QuestionModel]

class SurveyUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    questions: Optional[List[QuestionModel]] = None
    status: Optional[Literal['active', 'closed']] = None

class SurveyResponse(BaseModel):
    id: str
    user_id: str
    title: str
    description: str
    questions: List[QuestionModel]
    status: str
    created_at: str
    updated_at: str
    response_count: int = 0

class AnswerModel(BaseModel):
    question_id: str
    answer: str

class ResponseSubmit(BaseModel):
    respondent_email: Optional[EmailStr] = None
    answers: List[AnswerModel]

class ResponseData(BaseModel):
    id: str
    survey_id: str
    respondent_email: Optional[str]
    answers: List[AnswerModel]
    submitted_at: str

class AnalyticsData(BaseModel):
    total_responses: int
    completion_rate: float
    question_analytics: List[dict]

def create_access_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {
        'user_id': user_id,
        'exp': expire
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        if not user_id:
            raise HTTPException(status_code=401, detail='Invalid token')
        return user_id
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail='Token expired')
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail='Invalid token')

@api_router.post('/auth/register')
async def register(user_data: UserRegister):
    existing = await db.users.find_one({'email': user_data.email}, {'_id': 0})
    if existing:
        raise HTTPException(status_code=400, detail='Email already registered')
    
    hashed_password = bcrypt.hashpw(user_data.password.encode('utf-8'), bcrypt.gensalt())
    user_id = str(uuid.uuid4())
    user_doc = {
        'id': user_id,
        'email': user_data.email,
        'password_hash': hashed_password.decode('utf-8'),
        'name': user_data.name,
        'created_at': datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    token = create_access_token(user_id)
    
    return {
        'token': token,
        'user': UserResponse(
            id=user_id,
            email=user_data.email,
            name=user_data.name,
            created_at=user_doc['created_at']
        )
    }

@api_router.post('/auth/login')
async def login(credentials: UserLogin):
    user = await db.users.find_one({'email': credentials.email}, {'_id': 0})
    if not user:
        raise HTTPException(status_code=401, detail='Invalid credentials')
    
    if not bcrypt.checkpw(credentials.password.encode('utf-8'), user['password_hash'].encode('utf-8')):
        raise HTTPException(status_code=401, detail='Invalid credentials')
    
    token = create_access_token(user['id'])
    
    return {
        'token': token,
        'user': UserResponse(
            id=user['id'],
            email=user['email'],
            name=user['name'],
            created_at=user['created_at']
        )
    }

@api_router.get('/auth/me')
async def get_current_user(user_id: str = Depends(verify_token)):
    user = await db.users.find_one({'id': user_id}, {'_id': 0, 'password_hash': 0})
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    
    return UserResponse(**user)

@api_router.post('/surveys', response_model=SurveyResponse)
async def create_survey(survey_data: SurveyCreate, user_id: str = Depends(verify_token)):
    survey_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    survey_doc = {
        'id': survey_id,
        'user_id': user_id,
        'title': survey_data.title,
        'description': survey_data.description,
        'questions': [q.model_dump() for q in survey_data.questions],
        'status': 'active',
        'created_at': now,
        'updated_at': now
    }
    
    await db.surveys.insert_one(survey_doc)
    
    return SurveyResponse(
        id=survey_id,
        user_id=user_id,
        title=survey_data.title,
        description=survey_data.description,
        questions=survey_data.questions,
        status='active',
        created_at=now,
        updated_at=now,
        response_count=0
    )

@api_router.get('/surveys', response_model=List[SurveyResponse])
async def get_surveys(user_id: str = Depends(verify_token)):
    surveys = await db.surveys.find({'user_id': user_id}, {'_id': 0}).to_list(1000)
    
    result = []
    for survey in surveys:
        response_count = await db.responses.count_documents({'survey_id': survey['id']})
        result.append(SurveyResponse(**survey, response_count=response_count))
    
    return result

@api_router.get('/surveys/{survey_id}', response_model=SurveyResponse)
async def get_survey(survey_id: str):
    survey = await db.surveys.find_one({'id': survey_id}, {'_id': 0})
    if not survey:
        raise HTTPException(status_code=404, detail='Survey not found')
    
    response_count = await db.responses.count_documents({'survey_id': survey_id})
    return SurveyResponse(**survey, response_count=response_count)

@api_router.put('/surveys/{survey_id}', response_model=SurveyResponse)
async def update_survey(survey_id: str, update_data: SurveyUpdate, user_id: str = Depends(verify_token)):
    survey = await db.surveys.find_one({'id': survey_id}, {'_id': 0})
    if not survey:
        raise HTTPException(status_code=404, detail='Survey not found')
    
    if survey['user_id'] != user_id:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    update_dict = update_data.model_dump(exclude_unset=True)
    if 'questions' in update_dict:
        update_dict['questions'] = [q.model_dump() for q in update_data.questions]
    
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.surveys.update_one({'id': survey_id}, {'$set': update_dict})
    
    updated_survey = await db.surveys.find_one({'id': survey_id}, {'_id': 0})
    response_count = await db.responses.count_documents({'survey_id': survey_id})
    
    return SurveyResponse(**updated_survey, response_count=response_count)

@api_router.delete('/surveys/{survey_id}')
async def delete_survey(survey_id: str, user_id: str = Depends(verify_token)):
    survey = await db.surveys.find_one({'id': survey_id}, {'_id': 0})
    if not survey:
        raise HTTPException(status_code=404, detail='Survey not found')
    
    if survey['user_id'] != user_id:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    await db.surveys.delete_one({'id': survey_id})
    await db.responses.delete_many({'survey_id': survey_id})
    
    return {'message': 'Survey deleted successfully'}

@api_router.post('/surveys/{survey_id}/responses', response_model=ResponseData)
async def submit_response(survey_id: str, response_data: ResponseSubmit):
    survey = await db.surveys.find_one({'id': survey_id}, {'_id': 0})
    if not survey:
        raise HTTPException(status_code=404, detail='Survey not found')
    
    if survey['status'] != 'active':
        raise HTTPException(status_code=400, detail='Survey is closed')
    
    response_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    response_doc = {
        'id': response_id,
        'survey_id': survey_id,
        'respondent_email': response_data.respondent_email,
        'answers': [a.model_dump() for a in response_data.answers],
        'submitted_at': now
    }
    
    await db.responses.insert_one(response_doc)
    
    return ResponseData(
        id=response_id,
        survey_id=survey_id,
        respondent_email=response_data.respondent_email,
        answers=response_data.answers,
        submitted_at=now
    )

@api_router.get('/surveys/{survey_id}/responses', response_model=List[ResponseData])
async def get_responses(survey_id: str, user_id: str = Depends(verify_token)):
    survey = await db.surveys.find_one({'id': survey_id}, {'_id': 0})
    if not survey:
        raise HTTPException(status_code=404, detail='Survey not found')
    
    if survey['user_id'] != user_id:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    responses = await db.responses.find({'survey_id': survey_id}, {'_id': 0}).to_list(10000)
    return [ResponseData(**r) for r in responses]

@api_router.get('/surveys/{survey_id}/analytics', response_model=AnalyticsData)
async def get_analytics(survey_id: str, user_id: str = Depends(verify_token)):
    survey = await db.surveys.find_one({'id': survey_id}, {'_id': 0})
    if not survey:
        raise HTTPException(status_code=404, detail='Survey not found')
    
    if survey['user_id'] != user_id:
        raise HTTPException(status_code=403, detail='Not authorized')
    
    responses = await db.responses.find({'survey_id': survey_id}, {'_id': 0}).to_list(10000)
    total_responses = len(responses)
    
    question_analytics = []
    for question in survey['questions']:
        analytics = {
            'question_id': question['id'],
            'question_text': question['text'],
            'question_type': question['type'],
            'responses': []
        }
        
        if question['type'] == 'multiple_choice':
            option_counts = {opt: 0 for opt in question.get('options', [])}
            for response in responses:
                for answer in response['answers']:
                    if answer['question_id'] == question['id']:
                        if answer['answer'] in option_counts:
                            option_counts[answer['answer']] += 1
            
            analytics['responses'] = [{'option': k, 'count': v} for k, v in option_counts.items()]
        else:
            for response in responses:
                for answer in response['answers']:
                    if answer['question_id'] == question['id']:
                        analytics['responses'].append({'answer': answer['answer']})
        
        question_analytics.append(analytics)
    
    return AnalyticsData(
        total_responses=total_responses,
        completion_rate=100.0 if total_responses > 0 else 0.0,
        question_analytics=question_analytics
    )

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