import os,pathlib,json,hashlib,socket,datetime
for key in ['OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','VECLIB_MAXIMUM_THREADS','NUMEXPR_NUM_THREADS']:os.environ[key]='2'
import onnxruntime as ort
import soundfile as sf
import numpy as np
from kokoro_onnx import Kokoro
import espeakng_loader
runtime=pathlib.Path('/Volumes/T9/Developer/Builds/halyard-kokoro-audition-20261203.Dw7G12');import sys;out=pathlib.Path(sys.argv[1]);cache=out/'cache';cache.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
model=runtime/'models/kokoro-v1.0.int8.onnx';voices=runtime/'models/voices-v1.0.bin';modelsha='ae315a79b623f244700e4afb9246c46a26066782e049ba174bf3ba433970ee9c';voicesha='bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d'
assert sha(model)==modelsha and sha(voices)==voicesha
producer=sha(pathlib.Path(__file__));voice='af_heart'
def offline(*args,**kwargs):raise RuntimeError('Network disabled during local narration synthesis')
socket.socket.connect=offline;socket.create_connection=offline
opts=ort.SessionOptions();opts.intra_op_num_threads=2;opts.inter_op_num_threads=1;opts.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL
engine=Kokoro.from_session(ort.InferenceSession(str(model),sess_options=opts,providers=['CPUExecutionProvider']),str(voices));assert voice in engine.get_voices()
scripts=json.loads((out/'scripts.json').read_text());receipts=[]
for kind,lines in scripts.items():
 dest=out/(kind+'.json');assert not dest.exists(),'Preserve prior manifest; choose a new batch directory.'
 imported=[]
 for line in lines:
  text=line['text'];key=hashlib.sha256(json.dumps([text,voice,modelsha,voicesha,producer,1.0]).encode()).hexdigest();wav=cache/(key+'.wav');metadata=cache/(key+'.json')
  if wav.exists():
   previous=json.loads(metadata.read_text());assert sha(wav)==previous['sha256'] and previous['text']==text
  else:
   audio,sr=engine.create(text,voice=voice,speed=1.0,lang='en-us');assert np.isfinite(audio).all() and len(audio)>sr*.2 and np.max(np.abs(audio))>0
   sf.write(wav,audio,sr,subtype='PCM_16');metadata.write_text(json.dumps({'text':text,'sha256':sha(wav)}))
  info=sf.info(wav);assert info.samplerate==24000 and info.channels==1 and info.subtype=='PCM_16' and info.duration>0
  imported.append({'id':line['id'],'text':text,'file':str(wav),'sha256':sha(wav),'durationSeconds':info.duration})
 manifest={'schema':1,'engine':'kokoro-onnx0.6.0, ONNX Runtime1.32 CPU','voice':voice,'licence':'Apache-2.0 Kokoro model/voice assets; MIT wrapper; GPL-3.0 eSpeak/phonemizer runtime (retained locally), see verified source receipts. No human performance/publication approval.','provenance':{'modelSha256':modelsha,'voicesSha256':voicesha,'producerScript':str(pathlib.Path(__file__)),'producerSha256':producer,'modelReceipt':str(runtime/'model-receipt.json'),'modelReceiptSha256':sha(runtime/'model-receipt.json'),'licenceReceipt':str(runtime/'license-receipt.json'),'licenceReceiptSha256':sha(runtime/'license-receipt.json'),'inputScriptsSha256':sha(out/'scripts.json'),'threads':{'intraOp':2,'interOp':1},'networkDisabledDuringSynthesis':True,'audioListened':False,'premiumApproved':False},'lines':imported}
 dest.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');receipts.append({'kind':kind,'lines':len(imported),'manifest':str(dest),'sha256':sha(dest),'speechSeconds':sum(a['durationSeconds'] for a in imported)})
(out/'batch-receipt.json').write_text(json.dumps({'createdUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sourceLicenceReceiptsRetained':True,'records':receipts,'approved':0},indent=2));print(json.dumps(receipts))
