import base64
import os
import json
import sys
import numpy as np
from faster_whisper import WhisperModel

threads = max(1, min(6, (os.cpu_count() or 2) // 2))
model = WhisperModel(os.environ.get('SKY_MODEL', 'speech-model'), device='cpu', compute_type='int8', cpu_threads=threads)
print('ready', flush=True)
for line in sys.stdin:
    try:
        request = json.loads(line)
        audio = np.frombuffer(base64.b64decode(request['pcm']), dtype='<i2').astype(np.float32) / 32768
        language = request['language']
        segments, _ = model.transcribe(audio, language=None if language == 'auto' else language,
                                       task='transcribe', beam_size=2, temperature=0, condition_on_previous_text=False)
        print(json.dumps(''.join(segment.text for segment in segments).strip()), flush=True)
    except Exception:
        print('null', flush=True)
