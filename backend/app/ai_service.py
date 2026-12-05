
from google import genai
from app.config import GEMINI_API_KEY

client = genai.Client(api_key=GEMINI_API_KEY)


async def generate_answer(question: str, context: str):

    prompt = f"""
    You are DocuMind AI, a PDF assistant.

    Answer the user's question using ONLY
    the information provided in the document.

    If the answer is not available,
    say: Answer not found in the document.

    Document:
    {context}

    Question:
    {question}
    """

    response = await client.aio.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    return response.text
