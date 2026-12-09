import json
import os
import re


def ask(system: str, user: str, max_tokens=4000) -> str:
    import anthropic
    client = anthropic.Anthropic()
    msg = client.messages.create(
        model=os.environ.get("DRAMA_MODEL", "claude-sonnet-5-5"),
        max_tokens=max_tokens, system=system,
        messages=[{"role": "user", "content": user}])
    return "".join(b.text for b in msg.content if b.type == "text")


def ask_json(system: str, user: str, max_tokens=4000) -> dict:
    text = ask(system + "\n반드시 유효한 JSON 객체 하나만 출력하라.", user, max_tokens)
    m = re.search(r"\{.*\}", text, re.S)
    return json.loads(m.group(0))
