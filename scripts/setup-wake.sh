#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
"${LIMI_SETUP_PYTHON:-python3}" -m venv work/wake-venv
work/wake-venv/bin/pip install 'vosk==0.3.44'
mkdir -p work/models
curl --fail --location https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip -o work/models/vosk-model-small-en-us-0.15.zip
unzip -qo work/models/vosk-model-small-en-us-0.15.zip -d work/models
