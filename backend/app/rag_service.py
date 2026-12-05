
import faiss
import numpy as np
import os
import pickle
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("all-MiniLM-L6-v2")


def create_chunks(pages, chunk_size=500, overlap=100):

    chunks = []

    for page in pages:
        text = page["text"]
        page_number = page["page"]

        start = 0

        while start < len(text):
            end = start + chunk_size

            chunk_text = text[start:end]

            if chunk_text.strip():
                chunks.append({
                    "text": chunk_text,
                    "page": page_number
                })

            start += chunk_size - overlap

    return chunks


def create_vector_index(chunks):

    texts = [chunk["text"] for chunk in chunks]

    embeddings = model.encode(
        texts,
        convert_to_numpy=True
    )

    embeddings = embeddings.astype("float32")

    faiss.normalize_L2(embeddings)

    index = faiss.IndexFlatIP(embeddings.shape[1])

    index.add(embeddings)

    return index


def search_chunks(question, chunks, index, top_k=3):

    question_embedding = model.encode(
        [question],
        convert_to_numpy=True
    ).astype("float32")

    faiss.normalize_L2(question_embedding)

    scores, indices = index.search(
        question_embedding,
        min(top_k, len(chunks))
    )

    results = []

    for idx in indices[0]:
        if idx != -1:
            results.append(chunks[idx])

    return results

VECTOR_DIR = "vector_store"
os.makedirs(VECTOR_DIR, exist_ok=True)


def save_vector_store(document_id, chunks, index):

    index_path = os.path.join(
        VECTOR_DIR,
        f"{document_id}.index"
    )

    chunks_path = os.path.join(
        VECTOR_DIR,
        f"{document_id}.pkl"
    )

    faiss.write_index(index, index_path)

    with open(chunks_path, "wb") as file:
        pickle.dump(chunks, file)


def load_vector_store(document_id):

    index_path = os.path.join(
        VECTOR_DIR,
        f"{document_id}.index"
    )

    chunks_path = os.path.join(
        VECTOR_DIR,
        f"{document_id}.pkl"
    )

    if not os.path.exists(index_path):
        return None, None

    index = faiss.read_index(index_path)

    with open(chunks_path, "rb") as file:
        chunks = pickle.load(file)

    return chunks, index
