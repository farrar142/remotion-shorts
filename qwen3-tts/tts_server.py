"""Qwen3-TTS FastAPI inference server (GPU)."""

import io
import os
import base64
import tempfile
from contextlib import asynccontextmanager
from typing import Optional

import torch
import soundfile as sf
import uvicorn
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

model_custom_voice = None
model_voice_design = None
model_base = None

MODEL_NAME_CUSTOM = os.environ.get(
    "QWEN_TTS_CUSTOM_MODEL", "Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice"
)
MODEL_NAME_DESIGN = os.environ.get(
    "QWEN_TTS_DESIGN_MODEL", ""
)
MODEL_NAME_BASE = os.environ.get(
    "QWEN_TTS_BASE_MODEL", ""
)
DEVICE = os.environ.get("QWEN_TTS_DEVICE", "cuda:0")


def _load_model(model_name: str):
    from qwen_tts import Qwen3TTSModel

    return Qwen3TTSModel.from_pretrained(
        model_name,
        device_map=DEVICE,
        dtype=torch.bfloat16,
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    global model_custom_voice, model_voice_design, model_base
    if MODEL_NAME_CUSTOM:
        print(f"Loading CustomVoice model: {MODEL_NAME_CUSTOM}")
        model_custom_voice = _load_model(MODEL_NAME_CUSTOM)
        print("CustomVoice model loaded.")
    if MODEL_NAME_DESIGN:
        print(f"Loading VoiceDesign model: {MODEL_NAME_DESIGN}")
        model_voice_design = _load_model(MODEL_NAME_DESIGN)
        print("VoiceDesign model loaded.")
    if MODEL_NAME_BASE:
        print(f"Loading Base model: {MODEL_NAME_BASE}")
        model_base = _load_model(MODEL_NAME_BASE)
        print("Base model loaded.")
    yield


app = FastAPI(title="Qwen3-TTS Server", lifespan=lifespan)


def _wav_to_base64(wav_data, sr: int) -> str:
    buf = io.BytesIO()
    sf.write(buf, wav_data, sr, format="WAV")
    buf.seek(0)
    return base64.b64encode(buf.read()).decode("utf-8")


# ---------- Custom Voice ----------


class CustomVoiceRequest(BaseModel):
    text: str
    language: str = "Auto"
    speaker: str = "Vivian"
    instruct: Optional[str] = None


@app.post("/custom_voice")
def custom_voice(req: CustomVoiceRequest):
    if model_custom_voice is None:
        raise HTTPException(status_code=503, detail="CustomVoice model not loaded")

    kwargs = dict(text=req.text, language=req.language, speaker=req.speaker)
    if req.instruct:
        kwargs["instruct"] = req.instruct
    wavs, sr = model_custom_voice.generate_custom_voice(**kwargs)
    return {"audio_base64": _wav_to_base64(wavs[0], sr), "sample_rate": sr}


# ---------- Voice Design ----------


class VoiceDesignRequest(BaseModel):
    text: str
    language: str = "Auto"
    instruct: str


@app.post("/voice_design")
def voice_design(req: VoiceDesignRequest):
    if model_voice_design is None:
        raise HTTPException(status_code=503, detail="VoiceDesign model not loaded")

    wavs, sr = model_voice_design.generate_voice_design(
        text=req.text, language=req.language, instruct=req.instruct
    )
    return {"audio_base64": _wav_to_base64(wavs[0], sr), "sample_rate": sr}


# ---------- Voice Clone ----------


class VoiceCloneRequest(BaseModel):
    text: str
    language: str = "Auto"
    ref_audio_base64: str
    ref_text: str


@app.post("/voice_clone")
def voice_clone(req: VoiceCloneRequest):
    if model_base is None:
        raise HTTPException(status_code=503, detail="Base model not loaded")

    audio_bytes = base64.b64decode(req.ref_audio_base64)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp.write(audio_bytes)
        tmp_path = tmp.name

    try:
        wavs, sr = model_base.generate_voice_clone(
            text=req.text,
            language=req.language,
            ref_audio=tmp_path,
            ref_text=req.ref_text,
        )
    finally:
        os.unlink(tmp_path)

    return {"audio_base64": _wav_to_base64(wavs[0], sr), "sample_rate": sr}


# ---------- Info ----------


@app.get("/info")
def info():
    models_loaded = []
    speakers = []
    languages = []
    if model_custom_voice is not None:
        models_loaded.append("custom_voice")
        try:
            speakers = list(model_custom_voice.get_supported_speakers())
        except Exception:
            speakers = [
                "Vivian", "Serena", "Uncle_Fu", "Dylan", "Eric",
                "Ryan", "Aiden", "Ono_Anna", "Sohee",
            ]
        try:
            languages = list(model_custom_voice.get_supported_languages())
        except Exception:
            languages = [
                "Chinese", "English", "Japanese", "Korean",
                "German", "French", "Russian", "Portuguese",
                "Spanish", "Italian", "Auto",
            ]
    if model_voice_design is not None:
        models_loaded.append("voice_design")
    if model_base is not None:
        models_loaded.append("base")
    return {
        "models_loaded": models_loaded,
        "speakers": speakers,
        "languages": languages,
    }


@app.get("/health")
def health():
    return {"status": "ok"}


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=9100)
