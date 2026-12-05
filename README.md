# DocuMind AI – Smart PDF Assistant

An AI-powered PDF chatbot that allows users to upload PDF documents and ask questions using Retrieval-Augmented Generation (RAG).

## Features

- User registration and secure login
- JWT-based authentication
- Forgot password with email OTP verification
- Upload and manage PDF documents
- Extract text from PDF pages
- Ask questions about uploaded documents
- AI-generated answers using Google Gemini
- RAG-based document search
- FAISS vector similarity search
- Display source pages for answers
- Chat history for each document
- User-specific document and chat access
- Dashboard statistics

## Tech Stack

**Frontend**
- React.js
- Vite
- JavaScript
- Axios
- CSS

**Backend**
- Python
- FastAPI
- Motor (asynchronous MongoDB driver)
- JWT Authentication
- Bcrypt

**AI & RAG**
- Google Gemini API
- Sentence Transformers
- FAISS
- PyPDF

**Database**
- MongoDB Atlas

## Project Structure

```text
DocuMind-AI/
├── backend/
│   ├── app/
│   │   ├── ai_service.py
│   │   ├── auth.py
│   │   ├── auth_schemas.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── email_service.py
│   │   ├── otp_service.py
│   │   └── rag_service.py
│   ├── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/shaikhmuzaffar5123/DocuMind-AI.git
cd DocuMind-AI
```

### 2. Backend Setup

```bash
cd backend

python -m venv venv
```

Activate virtual environment on Windows:

```powershell
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Environment Variables

Create a `.env` file inside the `backend/` directory.

Configure these variables with your own credentials:

```env
MONGODB_URL=your_mongodb_connection_string
DATABASE_NAME=your_database_name

GEMINI_API_KEY=your_gemini_api_key

JWT_SECRET_KEY=your_secure_secret_key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

SMTP_EMAIL=your_email
SMTP_APP_PASSWORD=your_email_app_password
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
```

Never upload your `.env` file or expose API keys and passwords.

### 4. Run Backend

From the `backend` directory:

```bash
uvicorn main:app --reload
```

Backend:

`http://127.0.0.1:8000`

API Documentation:

`http://127.0.0.1:8000/docs`

### 5. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install

npm run dev
```

Frontend:

`http://localhost:5173`

## How It Works

1. User registers and logs in.
2. User uploads a PDF document.
3. Backend extracts text from PDF pages.
4. Extracted text is divided into chunks.
5. Sentence Transformers generate embeddings.
6. FAISS stores and searches document vectors.
7. User asks a question about the document.
8. Relevant chunks are retrieved and sent to Gemini.
9. AI generates an answer with source page references.

## Security

- Password hashing using bcrypt
- JWT-based authentication
- Protected API endpoints
- User-specific document access
- User-specific chat history
- OTP verification for password reset
- Environment variables for sensitive credentials

## Author

**Muzaffar Shaikh**

- GitHub: https://github.com/shaikhmuzaffar5123
- Portfolio: https://muzaffar-portfolio-inky.vercel.app/

---

⭐ If you find this project useful, consider giving it a star!