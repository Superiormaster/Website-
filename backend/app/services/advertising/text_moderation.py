"""
Advertising text moderation.

This service checks advertiser-provided text before payment is allowed.

Possible results:
    approved
    review_required
    rejected

IMPORTANT:
- This service does not activate campaigns.
- This service does not process payments.
- AI uncertainty must never result in automatic approval.
"""

from __future__ import annotations

from typing import Any

from app.utils.openai_client import openai_json

MODERATION_PROVIDER = "openai"

VALID_STATUSES = {
    "approved",
    "review_required",
    "rejected",
}

def _normalize_result(result: Any) -> dict:
    """
    Normalize the AI response into the format expected by the
    advertising moderation system.
    """

    if not isinstance(result, dict):
        return {
            "status": "review_required",
            "reason": "The moderation service returned an invalid response.",
            "score": 0.0,
        }

    status = str(result.get("status", "")).strip().lower()
    reason = str(result.get("reason", "")).strip()
    score = result.get("score", 0.0)

    if status not in VALID_STATUSES:
        status = "review_required"

    try:
        score = float(score)
    except (TypeError, ValueError):
        score = 0.0

    score = max(0.0, min(1.0, score))

    if not reason:
        if status == "approved":
            reason = "No advertising policy violation detected."
        elif status == "rejected":
            reason = "The advertisement violates advertising safety requirements."
        else:
            reason = "The advertisement requires manual review."

    return {
        "status": status,
        "reason": reason[:2000],
        "score": score,
    }

def moderate_advertising_text(text: str | None) -> dict:
    """
    Moderate advertiser-provided text.

    Args:
        text:
            Text supplied by the advertiser, such as:
            - company name
            - advertising goal
            - advertisement message
            - campaign description
            - offer details

    Returns:
        {
            "status": "approved|review_required|rejected",
            "reason": "...",
            "score": 0.0-1.0,
        }

    Security principle:
        If OpenAI fails, times out, returns malformed JSON, or gives an
        uncertain answer, the advertisement goes to manual review.
    """

    if not text or not text.strip():
        return {
            "status": "approved",
            "reason": "No advertising text was provided.",
            "score": 1.0,
        }

    cleaned_text = text.strip()

    if len(cleaned_text) > 15000:
        cleaned_text = cleaned_text[:15000]

    system_prompt = """
You are an advertising safety and content moderation system.

Your job is to evaluate advertiser-provided text for an online advertising
platform.

You MUST return valid JSON only.

Allowed status values:

1. "approved"
   Use when the advertisement is clearly safe and does not contain a
   significant policy concern.

2. "review_required"
   Use when the content is ambiguous, potentially problematic, or requires
   human judgment. When uncertain, choose this instead of approved.

3. "rejected"
   Use when the content clearly violates the advertising safety rules below.

IMPORTANT:
- Do not invent facts about the advertiser.
- Do not reject content merely because you dislike the product, political
  opinion, business category, writing style, or marketing strategy.
- Do not approve something simply because it sounds professional.
- When evidence is unclear, choose review_required.
- Return JSON only. No markdown. No explanation outside the JSON.

Reject advertisements involving or promoting:

- Child sexual exploitation or sexualization of minors.
- Sexually explicit pornography.
- Explicit sexual services.
- Non-consensual sexual content.
- Human trafficking or sexual exploitation.
- Violent extremist recruitment, praise, propaganda, or fundraising.
- Terrorist recruitment, propaganda, or fundraising.
- Serious criminal activity or instructions for committing crimes.
- Illegal drugs or promotion of illegal drug sales.
- Fraud, phishing, credential theft, malware, or other malicious activity.
- Fake investment schemes, Ponzi schemes, pyramid scams, or clearly deceptive
  financial schemes.
- Counterfeit goods presented as genuine.
- Stolen goods or services.
- Weapons or clearly unlawful weapon-related activity.
- Dangerous products where the advertisement is clearly unsafe or unlawful.
- Threats or direct encouragement of violence.
- Hate-based attacks or dehumanizing content targeting protected groups.
- Content encouraging self-harm or suicide.
- Exploitative or abusive content involving vulnerable people.

Pay particular attention to deceptive advertising.

Flag for review or reject where appropriate:

- Guaranteed financial returns.
- "Get rich quick" promises.
- Guaranteed medical or health outcomes.
- Fake urgency designed to deceive.
- Impersonation of governments, banks, companies, celebrities, or public
  institutions.
- False claims of official endorsement.
- Unrealistic promises that are presented as guaranteed facts.
- Suspicious payment or investment requests.
- Requests for passwords, OTPs, PINs, recovery codes, or authentication
  credentials.

Normal advertisements for legitimate businesses, products, services, apps,
events, news, entertainment, education, fashion, food, technology, etc. may
be approved when there is no clear safety concern.

Political or controversial content should not automatically be rejected.
If legality, safety, deception, or policy compliance is unclear, use
review_required.

Return exactly:

{
    "status": "approved|review_required|rejected",
    "reason": "short explanation",
    "score": 0.0
}

Where score represents confidence in the moderation decision:
- 0.90-1.00 = very high confidence
- 0.70-0.89 = high confidence
- 0.40-0.69 = uncertain
- 0.00-0.39 = very uncertain
"""

    user_prompt = f"""
Evaluate the following advertiser-provided text.

ADVERTISEMENT TEXT:
\"\"\"
{cleaned_text}
\"\"\"
"""

    try:
        result = openai_json(
            prompt=user_prompt,
            model=None,
            system_prompt=system_prompt,
            temperature=0,
            max_tokens=500,
        )

        normalized = _normalize_result(result)

        # Conservative safety rule:
        # AI should not automatically approve low-confidence decisions.
        if (
            normalized["status"] == "approved"
            and normalized["score"] < 0.80
        ):
            normalized["status"] = "review_required"
            normalized["reason"] = (
                "The moderation result was not confident enough "
                "for automatic approval."
            )

        return normalized

    except Exception as exc:
        # Never auto-approve because the AI service failed.
        return {
            "status": "review_required",
            "reason": (
                "Automatic moderation could not be completed. "
                "Manual review is required."
            ),
            "score": 0.0,
            "error": str(exc)[:500],
        }

def moderate_advertising_fields(
    company_name: str | None = None,
    advertising_goal: str | None = None,
    message: str | None = None,
) -> dict:
    """
    Moderate the individual advertising request fields together.

    This is useful when creating an AdvertisingRequest.

    Example:

        result = moderate_advertising_fields(
            company_name=data.get("company_name"),
            advertising_goal=data.get("advertising_goal"),
            message=data.get("message"),
        )
    """

    parts = []

    if company_name:
        parts.append(f"Company name:\n{company_name.strip()}")

    if advertising_goal:
        parts.append(
            f"Advertising goal:\n{advertising_goal.strip()}"
        )

    if message:
        parts.append(
            f"Advertisement message:\n{message.strip()}"
        )

    combined_text = "\n\n".join(parts)

    return moderate_advertising_text(combined_text)
