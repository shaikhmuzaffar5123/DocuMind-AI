import email
from fastapi.middleware.cors import CORSMiddleware
from bson import ObjectId
import os
import uuid
from fastapi import Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.auth import (
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token,
    verify_access_token_payload
)
from datetime import datetime
from pathlib import Path
from pydantic import BaseModel
from app.ai_service import generate_answer
from contextlib import asynccontextmanager
from fastapi import FastAPI, UploadFile, File, HTTPException
from pypdf import PdfReader
from app.database import client, documents_collection,chats_collection,users_collection,password_resets_collection
from app.rag_service import (
    create_chunks,
    create_vector_index,
    save_vector_store,
    load_vector_store,
    search_chunks
)
from app.email_service import send_otp_email
from app.otp_service import (
    generate_otp,
    hash_otp,
    verify_otp,
    get_otp_expiry,
    is_otp_expired
)
from app.auth import hash_password, verify_password, create_access_token
from app.auth_schemas import RegisterRequest, LoginRequest, ForgotPasswordRequest, VerifyOTPRequest, ResetPasswordRequest
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await client.admin.command("ping")
    print("MongoDB Connected Successfully!")
    await users_collection.create_index(
    "email",
    unique=True
    )
    yield

    client.close()


app = FastAPI(
    title="DocuMind AI",
    version="1.0.0",
    lifespan=lifespan
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QuestionRequest(BaseModel):
    document_id: str
    question: str

@app.get("/")
async def home():
    return {"message": "DocuMind AI is running"}


@app.get("/db-check")
async def database_check():
    await client.admin.command("ping")
    return {"database": "Connected successfully"}
bearer_scheme = HTTPBearer()

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
):
    token = credentials.credentials

    payload = verify_access_token_payload(token)

    if not payload:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    user_id = payload.get("sub")
    token_version = payload.get("token_version", 0)

    if not user_id or not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=401,
            detail="Invalid user token"
        )

    user = await users_collection.find_one({
        "_id": ObjectId(user_id)
    })

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    if token_version != user.get("token_version", 0):
        raise HTTPException(
            status_code=401,
            detail="Token has been invalidated. Please login again."
        )

    return user
@app.post("/upload-pdf")
async def upload_pdf(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):

    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed"
        )

    content = await file.read()

    if not content.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file"
        )

    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="PDF must be smaller than 10 MB"
        )

    document_id = str(uuid.uuid4())
    file_path = os.path.join(
        UPLOAD_DIR,
        f"{document_id}.pdf"
    )

    try:
        with open(file_path, "wb") as pdf_file:
            pdf_file.write(content)

        reader = PdfReader(file_path)

        if reader.is_encrypted:
            raise HTTPException(
                status_code=400,
                detail="Encrypted PDFs are not supported"
            )

        pages = []

        for page_number, page in enumerate(reader.pages, start=1):
            text = page.extract_text() or ""

            if text.strip():
                pages.append({
                    "page": page_number,
                    "text": text
                })

        if not pages:
            raise HTTPException(
                status_code=400,
                detail="No readable text found in PDF"
            )
        # Create text chunks
        chunks = create_chunks(pages)

        if not chunks:
            raise HTTPException(
                status_code=400,
                detail="No readable text chunks found"
            )

        # Generate vector index
        index = create_vector_index(chunks)

        # Save FAISS index
        save_vector_store(
            document_id,
            chunks,
            index
        )
         
        document = {
    "document_id": document_id,
    "user_id": str(current_user["_id"]),
    "filename": file.filename,
    "file_path": file_path,
    "total_pages": len(reader.pages),
    "pages": pages
}
        document["uploaded_at"] = datetime.utcnow()
        await documents_collection.insert_one(document)

        return {
            "message": "PDF uploaded successfully",
            "document_id": document_id,
            "filename": file.filename,
            "total_pages": len(reader.pages),
            "extracted_pages": len(pages),
            "uploaded_at": datetime.utcnow()
        }

    except HTTPException:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise

    except Exception as error:
        if os.path.exists(file_path):
            os.remove(file_path)

        raise HTTPException(
            status_code=500,
            detail=f"PDF processing failed: {str(error)}"
        )


@app.get("/documents")
async def get_documents(
    current_user: dict = Depends(get_current_user)
):
    documents = []

    cursor = documents_collection.find({
        "user_id": str(current_user["_id"])
    }).sort("_id", -1)

    async for document in cursor:
        documents.append({
            "document_id": str(document.get("document_id", document["_id"])),
            "filename": document.get("filename", "Unknown PDF"),
            "total_pages": document.get("total_pages", 0),
            "uploaded_at": document.get("uploaded_at"),
        })

    return documents
@app.get("/documents/{document_id}")
async def get_document_details(
    document_id: str,
    current_user: dict = Depends(get_current_user)
):
    document = await documents_collection.find_one({
        "document_id": document_id,
        "user_id": str(current_user["_id"])
    })

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    total_questions = await chats_collection.count_documents({
        "document_id": document_id,
        "user_id": str(current_user["_id"])
    })

    return {
        "document_id": document_id,
        "filename": document.get("filename", "Unknown PDF"),
        "total_pages": document.get("total_pages", 0),
        "uploaded_at": document.get("uploaded_at"),
        "total_questions": total_questions
    }

@app.delete("/documents/{document_id}")
async def delete_document(
    document_id: str,
    current_user: dict = Depends(get_current_user)
):
    # Find document owned by current user
    document = await documents_collection.find_one({
        "document_id": document_id,
        "user_id": str(current_user["_id"])
    })

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    # Project folders
    base_dir = Path(__file__).resolve().parent
    upload_dir = base_dir / "uploads"
    vector_dir = base_dir / "vector_store"

    # Delete original PDF
    pdf_path = upload_dir / f"{document_id}.pdf"

    if pdf_path.exists():
        pdf_path.unlink()

    # Delete FAISS index and chunks
    index_path = vector_dir / f"{document_id}.index"
    chunks_path = vector_dir / f"{document_id}.pkl"

    if index_path.exists():
        index_path.unlink()

    if chunks_path.exists():
        chunks_path.unlink()

    # Delete MongoDB record
    await documents_collection.delete_one({
        "document_id": document_id,
        "user_id": str(current_user["_id"])
    })

    return {
        "message": "Document deleted successfully",
        "document_id": document_id
    }

@app.post("/ask-question")
async def ask_question(
    request: QuestionRequest,
    current_user: dict = Depends(get_current_user)
):
    # Verify document ownership
    document = await documents_collection.find_one({
        "document_id": request.document_id,
        "user_id": str(current_user["_id"])
    })

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    # Load vector store
    chunks, index = load_vector_store(
        request.document_id
    )

    if index is None:
        raise HTTPException(
            status_code=404,
            detail="Vector index not found"
        )

    # Search relevant chunks
    relevant_chunks = search_chunks(
        request.question,
        chunks,
        index,
        top_k=3
    )

    context = "\n\n".join(
        [
            f"Page {chunk['page']}: {chunk['text']}"
            for chunk in relevant_chunks
        ]
    )

    # Generate AI answer
    answer = await generate_answer(
        request.question,
        context
    )

    source_pages = list(
        dict.fromkeys(
            chunk["page"]
            for chunk in relevant_chunks
        )
    )

    # Save chat with user ownership
    await chats_collection.insert_one({
        "document_id": request.document_id,
        "user_id": str(current_user["_id"]),
        "question": request.question,
        "answer": answer,
        "source_pages": source_pages
    })

    return {
        "question": request.question,
        "answer": answer,
        "source_pages": source_pages
    }

@app.get("/chat-history/{document_id}")
async def get_chat_history(
    document_id: str,
    current_user: dict = Depends(get_current_user)
):
    # Verify document ownership
    document = await documents_collection.find_one({
        "document_id": document_id,
        "user_id": str(current_user["_id"])
    })

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    chats = []

    cursor = chats_collection.find({
        "document_id": document_id,
        "user_id": str(current_user["_id"])
    }).sort("_id", 1)

    async for chat in cursor:
        chats.append({
            "question": chat.get("question", ""),
            "answer": chat.get("answer", ""),
            "source_pages": chat.get("source_pages", [])
        })

    return chats


@app.get("/dashboard-stats")
async def get_dashboard_stats(
    current_user: dict = Depends(get_current_user)
):
    user_id = str(current_user["_id"])

    # Total uploaded documents
    total_documents = await documents_collection.count_documents({
        "user_id": user_id
    })

    # Total questions asked
    total_questions = await chats_collection.count_documents({
        "user_id": user_id
    })

    # Latest 5 uploaded documents
    recent_documents = []

    cursor = documents_collection.find({
        "user_id": user_id
    }).sort("_id", -1).limit(5)

    async for document in cursor:
        recent_documents.append({
            "document_id": str(document.get("document_id", document["_id"])),
            "filename": document.get("filename", "Unknown PDF"),
            "total_pages": document.get("total_pages", 0)
        })

    return {
        "total_documents": total_documents,
        "total_questions": total_questions,
        "recent_documents": recent_documents
    }
    
@app.post("/register")
async def register_user(request: RegisterRequest):

    existing_user = await users_collection.find_one({
        "email": request.email.lower()
    })

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    
    user = {
    "name": request.name.strip(),
    "email": request.email.lower().strip(),
    "hashed_password": hash_password(request.password),
    "token_version": 0,
    "created_at": datetime.utcnow()
    }


    await users_collection.insert_one(user)

    return {
        "message": "User registered successfully"
    }

@app.post("/login")
async def login_user(request: LoginRequest):

    user = await users_collection.find_one({
        "email": request.email.lower()
    })

    if not user or not verify_password(
        request.password,
        user["hashed_password"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    access_token = create_access_token({
    "sub": str(user["_id"]),
    "token_version": user.get("token_version", 0)
})

    return {
        "message": "Login successful",
        "access_token": access_token,
        "token_type": "bearer"
    }
    


@app.post("/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):

    email = request.email.lower()

    # Check user exists
    user = await users_collection.find_one({
        "email": email
    })

    # Generic response to avoid revealing registered emails
    if not user:
        return {
            "message": "If the email is registered, an OTP will be sent."
        }

    # Generate secure OTP
    otp = generate_otp()

    # Check OTP resend cooldown
    existing_reset = await password_resets_collection.find_one({
        "email": email
    })

    if existing_reset and existing_reset.get("created_at"):
        elapsed = (
            datetime.utcnow() - existing_reset["created_at"]
        ).total_seconds()

        remaining = 60 - int(elapsed)

        if remaining > 0:
            raise HTTPException(
                status_code=429,
                detail=f"Please wait {remaining} seconds before requesting another OTP."
            )

    # Remove previous OTP requests
    await password_resets_collection.delete_many({
        "email": email
    })

    # Save hashed OTP in MongoDB
    result = await password_resets_collection.insert_one({
        "email": email,
        "otp_hash": hash_otp(otp),
        "expires_at": get_otp_expiry(),
        "created_at": datetime.utcnow(),
        "attempts": 0,
        "verified": False
    })

    # Send OTP through Gmail
    try:
        await send_otp_email(email, otp)

    except Exception:
        await password_resets_collection.delete_one({
            "_id": result.inserted_id
        })

        raise HTTPException(
            status_code=500,
            detail="Unable to send OTP email. Please try again."
        )

    return {
        "message": "If the email is registered, an OTP will be sent."
    }

    

@app.post("/verify-otp")
async def verify_reset_otp(request: VerifyOTPRequest):

    email = request.email.lower()

    reset_record = await password_resets_collection.find_one({
        "email": email
    })

    if not reset_record:
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired OTP"
        )

    if is_otp_expired(reset_record["expires_at"]):
        await password_resets_collection.delete_one({
            "_id": reset_record["_id"]
        })

        raise HTTPException(
            status_code=400,
            detail="OTP has expired"
        )

    if reset_record["attempts"] >= 5:
        raise HTTPException(
            status_code=429,
            detail="Maximum OTP attempts exceeded"
        )

    if not verify_otp(request.otp, reset_record["otp_hash"]):
        await password_resets_collection.update_one(
            {"_id": reset_record["_id"]},
            {"$inc": {"attempts": 1}}
        )

        raise HTTPException(
            status_code=400,
            detail="Invalid OTP"
        )

    await password_resets_collection.update_one(
        {"_id": reset_record["_id"]},
        {"$set": {"verified": True}}
    )

    return {
        "message": "OTP verified successfully"
    }


@app.post("/reset-password")
async def reset_password(request: ResetPasswordRequest):

    email = request.email.lower()

    reset_record = await password_resets_collection.find_one({
        "email": email
    })

    if not reset_record or not reset_record.get("verified"):
        raise HTTPException(
            status_code=400,
            detail="Please verify OTP first"
        )

    if is_otp_expired(reset_record["expires_at"]):
        await password_resets_collection.delete_one({
            "_id": reset_record["_id"]
        })

        raise HTTPException(
            status_code=400,
            detail="OTP has expired"
        )

    user = await users_collection.find_one({
        "email": email
    })

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    new_hashed_password = hash_password(request.new_password)

    await users_collection.update_one(
    {"_id": user["_id"]},
    {
        "$set": {
            "hashed_password": new_hashed_password
        },
        "$inc": {
            "token_version": 1
        }
    }
)

    # Delete used OTP
    await password_resets_collection.delete_one({
        "_id": reset_record["_id"]
    })

    return {
        "message": "Password reset successful. Please login again."
    }

@app.get("/me")
async def get_my_profile(
    current_user: dict = Depends(get_current_user)
):
    return {
        "name": current_user["name"],
        "email": current_user["email"]
    }
