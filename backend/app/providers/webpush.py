import base64
import json
import os
from pathlib import Path

from cryptography.hazmat.primitives import serialization as fmt
from cryptography.hazmat.primitives.asymmetric import ec
from pywebpush import webpush


class PushProvider:
    def __init__(self, key_path: Path):
        self.key_path = key_path

    def initialize(self) -> None:
        if not self.key_path.exists():
            key = ec.generate_private_key(ec.SECP256R1())
            pem = key.private_bytes(
                fmt.Encoding.PEM, fmt.PrivateFormat.PKCS8, fmt.NoEncryption()
            )
            with self.key_path.open("xb") as file:
                self.key_path.chmod(0o600)
                file.write(pem)

    def public_key(self) -> str:
        key = fmt.load_pem_private_key(self.key_path.read_bytes(), None)
        raw = key.public_key().public_bytes(
            fmt.Encoding.X962, fmt.PublicFormat.UncompressedPoint
        )
        return base64.urlsafe_b64encode(raw).decode().rstrip("=")

    def deliver(self, info: str, body: str) -> None:
        payload = {"title": "Morning Glass · Chào buổi sáng!", "body": body}
        webpush(
            subscription_info=json.loads(info),
            data=json.dumps(payload, ensure_ascii=False),
            vapid_private_key=str(self.key_path),
            vapid_claims={"sub": os.getenv("VAPID_SUBJECT", "mailto:admin@example.org")},
            ttl=1800,
            timeout=10,
        )
