from getpass import getpass
from hashlib import scrypt
from pathlib import Path
from secrets import token_bytes
import re

username = input("Admin username: ").strip()
if not re.fullmatch(r"[A-Za-z0-9_.@-]{1,80}", username):
    raise SystemExit("Enter a username with letters, numbers, dots, underscores, @ or hyphens.")
password = getpass("Admin password (at least 10 characters): ")
if not 10 <= len(password) or len(password.encode("utf-8")) > 1024:
    raise SystemExit("Use at least 10 characters and at most 1024 UTF-8 bytes.")
if password != getpass("Repeat password: "):
    raise SystemExit("Passwords did not match.")
salt = token_bytes(16)
digest = scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1)
try:
    with Path(__file__).with_name(".env").open("x", encoding="utf-8") as config:
        config.write(f"MEP_USERNAME={username}\nMEP_PASSWORD_VERIFIER={salt.hex()}:{digest.hex()}\n")
except FileExistsError:
    raise SystemExit(".env already exists. Move it elsewhere before creating a new one.")
print("Saved .env. Keep it private. Add MEP_GITHUB_TOKEN to .env for local editing or to Render Environment Variables for deployed editing.")
