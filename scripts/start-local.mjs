import{existsSync}from'node:fs';import{resolve}from'node:path';import{pathToFileURL}from'node:url';
const python='/private/tmp/limi-lighting-wake-runtime/bin/python',model='/private/tmp/limi-lighting-wake-model/vosk-model-small-en-us-0.15';
if(!process.env.LIMI_WAKE_PYTHON&&existsSync(python))process.env.LIMI_WAKE_PYTHON=python;
if(!process.env.LIMI_WAKE_MODEL&&existsSync(model))process.env.LIMI_WAKE_MODEL=model;
if(process.env.LIMI_RUNTIME_DIR){const runtime=resolve(process.env.LIMI_RUNTIME_DIR);process.env.LIMI_KIOSK_ROOT=runtime;process.env.LIMI_WAKE_SCRIPT=runtime+'/recognizer.py';await import(pathToFileURL(runtime+'/server.bundle.mjs'));}else await import('../server/index.mjs');
