"""Local-only, constrained-vocabulary wake recognition. No network or audio storage."""
import base64,json,os,sys
from vosk import Model,KaldiRecognizer,SetLogLevel
SetLogLevel(-1)
PHRASES=['hey lee me','hey lemmy','hey leamy']
class Detector:
    def __init__(self, model):
        self.rec=KaldiRecognizer(model,16000,json.dumps(PHRASES+['[unk]']))
        self.rec.SetWords(True)
        self.fired=False
    def feed(self, pcm):
        if self.fired:return False
        if not self.rec.AcceptWaveform(pcm):return False
        result=json.loads(self.rec.Result())
        text=result.get('text','').strip()
        words=result.get('result',[])
        confidence=sum(w.get('conf',0) for w in words)/max(1,len(words))
        if text in PHRASES and confidence>=0.78 and len(words)>=2:
            self.fired=True
            return True
        return False

def main():
    model=Model(os.environ.get('LIMI_WAKE_MODEL','work/models/vosk-model-small-en-us-0.15'))
    detectors={}
    def emit(event):print(json.dumps(event),flush=True)
    emit({'type':'loaded'})
    for line in sys.stdin:
        message={}
        try:
            message=json.loads(line);key=message.get('id');op=message.get('op')
            if op=='open':
                detectors[key]=Detector(model);emit({'id':key,'type':'ready'})
            elif op=='close':detectors.pop(key,None)
            elif op=='audio' and key in detectors:
                if detectors[key].feed(base64.b64decode(message['data'],validate=True)):
                    emit({'id':key,'type':'wake'});detectors.pop(key,None)
        except Exception:
            emit({'id':message.get('id') if isinstance(message,dict) else None,'type':'error'})
if __name__=='__main__':main()
