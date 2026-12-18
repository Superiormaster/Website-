import base64
import json
import logging
import os
from typing import Any, Optional

import requests


logger = logging.getLogger(__name__)

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

OPENAI_API_URL = os.getenv(
    "OPENAI_API_URL",
    "https://api.openai.com/v1/chat/completions",
)

OPENAI_MODEL = os.getenv(
    "OPENAI_MODEL",
    "gpt-4.1-mini",
)

OPENAI_TIMEOUT = int(
    os.getenv(
        "OPENAI_TIMEOUT",
        "60",
    )
)

def get_headers():
    if not OPENAI_API_KEY:
        raise RuntimeError(
            "OPENAI_API_KEY is not configured."
        )

    return {
        "Authorization": f"Bearer {OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }

def _request_openai(
    payload: dict,
    timeout: Optional[int] = None,
) -> Optional[dict]:

    try:
        response = requests.post(
            OPENAI_API_URL,
            headers=get_headers(),
            json=payload,
            timeout=timeout or OPENAI_TIMEOUT,
        )

    except requests.Timeout:
        logger.exception(
            "OpenAI request timed out."
        )
        return None

    except requests.RequestException:
        logger.exception(
            "OpenAI request failed."
        )
        return None

    except Exception:
        logger.exception(
            "Unexpected OpenAI client error."
        )
        return None

    if response.status_code != 200:
        logger.error(
            "OpenAI API error %s: %s",
            response.status_code,
            response.text[:2000],
        )
        return None

    try:
        return response.json()

    except ValueError:
        logger.error(
            "OpenAI returned invalid JSON."
        )
        return None

def extract_text(response: Optional[dict]) -> Optional[str]:
    """
    Extract assistant text from a Chat Completions response.
    """

    if not response:
        return None

    try:
        choices = response.get(
            "choices",
            [],
        )

        if not choices:
            return None

        message = choices[0].get(
            "message",
            {},
        )

        content = message.get(
            "content"
        )

        if isinstance(content, str):
            return content.strip()

        # Some multimodal responses may return content
        # as a list of content blocks.
        if isinstance(content, list):

            parts = []

            for item in content:

                if not isinstance(item, dict):
                    continue

                if item.get("type") == "text":

                    text = item.get(
                        "text",
                        "",
                    )

                    if text:
                        parts.append(text)

            if parts:
                return "\n".join(parts).strip()

    except Exception:
        logger.exception(
            "Failed to extract OpenAI response."
        )

    return None

def openai_chat(
    prompt: str,
    model: Optional[str] = None,
    system_prompt: str = (
        "You are a professional content moderation "
        "and advertising safety assistant."
    ),
    temperature: float = 0.0,
    max_tokens: int = 500,
) -> Optional[str]:
    """
    Send a text prompt to OpenAI.

    Returns:
        Assistant response as a string
        or None when the request fails.
    """

    if not prompt:
        return None

    payload = {
        "model": model or OPENAI_MODEL,
        "messages": [
            {
                "role": "system",
                "content": system_prompt,
            },
            {
                "role": "user",
                "content": prompt,
            },
        ],
        "temperature": temperature,
        "max_tokens": max_tokens,
    }

    response = _request_openai(
        payload
    )

    return extract_text(
        response
    )

def openai_json(
    prompt: str,
    model: Optional[str] = None,
    system_prompt: str = (
        "You are a professional content moderation "
        "assistant. Always return valid JSON."
    ),
    temperature: float = 0.0,
    max_tokens: int = 700,
) -> Optional[dict]:
    """
    Ask OpenAI for structured JSON.

    Attempts to handle responses where the model
    accidentally surrounds JSON with markdown/text.
    """

    result = openai_chat(
        prompt=prompt,
        model=model,
        system_prompt=system_prompt,
        temperature=temperature,
        max_tokens=max_tokens,
    )

    if not result:
        return None

    try:
        data = json.loads(result)

        if isinstance(data, dict):
            return data

    except json.JSONDecodeError:
        pass

    try:
        start = result.find("{")
        end = result.rfind("}") + 1

        if start == -1 or end <= start:
            raise ValueError(
                "No JSON object found."
            )

        clean = result[
            start:end
        ]

        data = json.loads(
            clean
        )

        if isinstance(data, dict):
            return data

    except Exception:
        logger.error(
            "Failed to parse OpenAI JSON response: %s",
            result[:3000],
        )

    return None

def openai_image(
    image_data: bytes,
    prompt: str,
    mime_type: str = "image/jpeg",
    model: Optional[str] = None,
    system_prompt: str = (
        "You are a professional advertising "
        "content moderation assistant."
    ),
    temperature: float = 0.0,
    max_tokens: int = 700,
) -> Optional[str]:
    """
    Send an image directly to OpenAI.

    The image is converted to a base64 data URL.

    This is intended for:
        JPG
        PNG
        WebP
        GIF frames

    The image is NOT uploaded to a public server.
    """

    if not image_data:
        return None

    encoded_image = base64.b64encode(
        image_data
    ).decode("utf-8")

    image_url = (
        f"data:{mime_type};base64,"
        f"{encoded_image}"
    )

    payload = {
        "model": model or OPENAI_MODEL,
        "messages": [
            {
                "role": "system",
                "content": system_prompt,
            },
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": prompt,
                    },
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": image_url,
                        },
                    },
                ],
            },
        ],
        "temperature": temperature,
        "max_tokens": max_tokens,
    }

    response = _request_openai(
        payload
    )

    return extract_text(
        response
    )

def openai_image_json(
    image_data: bytes,
    prompt: str,
    mime_type: str = "image/jpeg",
    model: Optional[str] = None,
    system_prompt: str = (
        "You are a professional advertising "
        "content moderation assistant. "
        "Return valid JSON only."
    ),
    temperature: float = 0.0,
    max_tokens: int = 700,
) -> Optional[dict]:
    """
    Send an image to OpenAI and parse the response as JSON.
    """

    result = openai_image(
        image_data=image_data,
        prompt=prompt,
        mime_type=mime_type,
        model=model,
        system_prompt=system_prompt,
        temperature=temperature,
        max_tokens=max_tokens,
    )

    if not result:
        return None

    try:
        data = json.loads(result)

        if isinstance(data, dict):
            return data

    except json.JSONDecodeError:
        pass

    try:
        start = result.find("{")
        end = result.rfind("}") + 1

        if start == -1 or end <= start:
            return None

        data = json.loads(
            result[start:end]
        )

        if isinstance(data, dict):
            return data

    except Exception:
        logger.error(
            "Failed to parse OpenAI image JSON response: %s",
            result[:3000],
        )

    return None

def image_bytes_from_file(
    file_path: str,
) -> bytes:

    with open(
        file_path,
        "rb",
    ) as file:

        return file.read()


def image_bytes_to_base64(
    image_data: bytes,
) -> str:

    return base64.b64encode(
        image_data
    ).decode("utf-8")

def openai_transcribe(
    audio_data: bytes,
    filename: str = "audio.wav",
    model: str = "gpt-4o-mini-transcribe",
    language: str | None = None,
    timeout: int | None = None,
) -> str | None:
    """
    Transcribe audio using OpenAI's transcription API.

    Returns:
        Transcribed text, or None if transcription fails.
    """

    if not OPENAI_API_KEY:
        return None

    if not audio_data:
        return None

    url = "https://api.openai.com/v1/audio/transcriptions"

    headers = {
        "Authorization": f"Bearer {OPENAI_API_KEY}",
    }

    files = {
        "file": (
            filename,
            audio_data,
            "audio/wav",
        )
    }

    data = {
        "model": model,
    }

    if language:
        data["language"] = language

    try:
        response = requests.post(
            url,
            headers=headers,
            files=files,
            data=data,
            timeout=timeout or OPENAI_TIMEOUT,
        )

        if response.status_code != 200:
            return None

        payload = response.json()

        text = payload.get("text")

        if not isinstance(text, str):
            return None

        return text.strip() or None

    except requests.RequestException:
        return None
    except (ValueError, TypeError):
        return None