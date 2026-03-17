"""MCP server that bridges to the Qwen3-TTS API server.

Runs as an HTTP server (Streamable HTTP transport) so it can stay alive
in a Docker container without requiring stdin/stdout piping.
"""

import asyncio
import base64
import json
import os
import sys
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path

import httpx
import uvicorn
from starlette.applications import Starlette
from starlette.routing import Mount

# MCP SDK imports
from mcp.server import Server
from mcp.server.streamable_http_manager import StreamableHTTPSessionManager
from mcp.types import TextContent, Tool

TTS_API_URL = os.environ.get("TTS_API_URL", "http://qwen3-tts:9100")
OUTPUT_DIR = os.environ.get("TTS_OUTPUT_DIR", "/outputs")

server = Server("qwen3-tts")


def _save_audio(audio_base64: str, prefix: str) -> str:
    """Decode base64 audio and save as WAV file, returning the path."""
    Path(OUTPUT_DIR).mkdir(parents=True, exist_ok=True)
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"{prefix}_{ts}.wav"
    filepath = os.path.join(OUTPUT_DIR, filename)
    audio_bytes = base64.b64decode(audio_base64)
    with open(filepath, "wb") as f:
        f.write(audio_bytes)
    return filepath


@server.list_tools()
async def list_tools():
    # Fetch available info from TTS server
    tools = [
        Tool(
            name="tts_custom_voice",
            description=(
                "Qwen3-TTS: Generate speech from text using a custom voice. "
                "Supports Chinese, English, Japanese, Korean, German, French, "
                "Russian, Portuguese, Spanish, Italian. "
                "Available speakers: Vivian, Serena, Uncle_Fu, Dylan, Eric, "
                "Ryan, Aiden, Ono_Anna, Sohee."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "text": {
                        "type": "string",
                        "description": "The text to synthesize into speech",
                    },
                    "language": {
                        "type": "string",
                        "description": "Language: Chinese, English, Japanese, Korean, German, French, Russian, Portuguese, Spanish, Italian, or Auto",
                        "default": "Auto",
                    },
                    "speaker": {
                        "type": "string",
                        "description": "Speaker name: Vivian, Serena, Uncle_Fu, Dylan, Eric, Ryan, Aiden, Ono_Anna, Sohee",
                        "default": "Vivian",
                    },
                    "instruct": {
                        "type": "string",
                        "description": "Optional instruction for voice style, e.g. 'Speak in a happy tone'",
                    },
                },
                "required": ["text"],
            },
        ),
        Tool(
            name="tts_voice_design",
            description=(
                "Qwen3-TTS: Design a custom voice from a natural language description "
                "and generate speech. Describe the desired voice characteristics."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "text": {
                        "type": "string",
                        "description": "The text to synthesize into speech",
                    },
                    "language": {
                        "type": "string",
                        "description": "Language for the output speech",
                        "default": "Auto",
                    },
                    "instruct": {
                        "type": "string",
                        "description": "Natural language description of the desired voice (e.g. 'A warm, gentle young female voice')",
                    },
                },
                "required": ["text", "instruct"],
            },
        ),
        Tool(
            name="tts_voice_clone",
            description=(
                "Qwen3-TTS: Clone a voice from a reference audio file and "
                "generate new speech with that voice."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "text": {
                        "type": "string",
                        "description": "The text to synthesize with the cloned voice",
                    },
                    "language": {
                        "type": "string",
                        "description": "Language for the output speech",
                        "default": "Auto",
                    },
                    "ref_audio_path": {
                        "type": "string",
                        "description": "Path to the reference audio WAV file for voice cloning",
                    },
                    "ref_text": {
                        "type": "string",
                        "description": "Transcript of the reference audio",
                    },
                },
                "required": ["text", "ref_audio_path", "ref_text"],
            },
        ),
        Tool(
            name="tts_info",
            description="Get information about loaded TTS models, available speakers, and languages.",
            inputSchema={
                "type": "object",
                "properties": {},
            },
        ),
    ]
    return tools


@server.call_tool()
async def call_tool(name: str, arguments: dict):
    async with httpx.AsyncClient(timeout=300) as client:
        try:
            if name == "tts_custom_voice":
                payload = {
                    "text": arguments["text"],
                    "language": arguments.get("language", "Auto"),
                    "speaker": arguments.get("speaker", "Vivian"),
                }
                if arguments.get("instruct"):
                    payload["instruct"] = arguments["instruct"]

                resp = await client.post(f"{TTS_API_URL}/custom_voice", json=payload)
                resp.raise_for_status()
                data = resp.json()
                filepath = _save_audio(data["audio_base64"], "custom_voice")
                return [
                    TextContent(
                        type="text",
                        text=f"Audio generated and saved to: {filepath}\nSample rate: {data['sample_rate']}",
                    )
                ]

            elif name == "tts_voice_design":
                payload = {
                    "text": arguments["text"],
                    "language": arguments.get("language", "Auto"),
                    "instruct": arguments["instruct"],
                }
                resp = await client.post(f"{TTS_API_URL}/voice_design", json=payload)
                resp.raise_for_status()
                data = resp.json()
                filepath = _save_audio(data["audio_base64"], "voice_design")
                return [
                    TextContent(
                        type="text",
                        text=f"Audio generated and saved to: {filepath}\nSample rate: {data['sample_rate']}",
                    )
                ]

            elif name == "tts_voice_clone":
                ref_path = arguments["ref_audio_path"]
                if not os.path.exists(ref_path):
                    return [
                        TextContent(
                            type="text",
                            text=f"Error: Reference audio file not found: {ref_path}",
                        )
                    ]
                with open(ref_path, "rb") as f:
                    ref_audio_b64 = base64.b64encode(f.read()).decode("utf-8")

                payload = {
                    "text": arguments["text"],
                    "language": arguments.get("language", "Auto"),
                    "ref_audio_base64": ref_audio_b64,
                    "ref_text": arguments["ref_text"],
                }
                resp = await client.post(f"{TTS_API_URL}/voice_clone", json=payload)
                resp.raise_for_status()
                data = resp.json()
                filepath = _save_audio(data["audio_base64"], "voice_clone")
                return [
                    TextContent(
                        type="text",
                        text=f"Audio generated and saved to: {filepath}\nSample rate: {data['sample_rate']}",
                    )
                ]

            elif name == "tts_info":
                resp = await client.get(f"{TTS_API_URL}/info")
                resp.raise_for_status()
                data = resp.json()
                return [
                    TextContent(
                        type="text",
                        text=json.dumps(data, indent=2, ensure_ascii=False),
                    )
                ]

            else:
                return [TextContent(type="text", text=f"Unknown tool: {name}")]

        except httpx.ConnectError:
            return [
                TextContent(
                    type="text",
                    text=f"Error: Cannot connect to TTS server at {TTS_API_URL}. Is it running?",
                )
            ]
        except httpx.HTTPStatusError as e:
            return [
                TextContent(
                    type="text",
                    text=f"TTS server error: {e.response.status_code} - {e.response.text}",
                )
            ]


MCP_PORT = int(os.environ.get("MCP_PORT", "9101"))


def create_app() -> Starlette:
    """Create Starlette ASGI app with Streamable HTTP MCP transport."""
    session_manager = StreamableHTTPSessionManager(app=server)

    @asynccontextmanager
    async def lifespan(app: Starlette) -> AsyncIterator[None]:
        async with session_manager.run():
            yield

    return Starlette(
        routes=[Mount("/mcp", app=session_manager.handle_request)],
        lifespan=lifespan,
    )


if __name__ == "__main__":
    print(f"Starting MCP server on http://0.0.0.0:{MCP_PORT}/mcp", flush=True)
    uvicorn.run(create_app(), host="0.0.0.0", port=MCP_PORT)
