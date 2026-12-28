#!/usr/bin/env bash
# Check local tooling on Ubuntu/WSL and print install hints for anything missing.
set -u
check() { if command -v "$1" >/dev/null 2>&1; then echo "OK   $1 $($1 --version 2>/dev/null | head -1)"; else echo "MISS $1 - $2"; fi; }
check node "install Node.js 20+ (see README)"
check npm "comes with Node.js"
check git "sudo apt install -y git"
check aws "install AWS CLI v2 (see README) - only needed for deployment"
check sam "install AWS SAM CLI (see README) - only needed for deployment"
check python3 "sudo apt install -y python3"
echo "Done. For local mock mode you only need node, npm and git."
