import assert from 'node:assert/strict';
import test from 'node:test';
import {synthesizeDemo} from '../src/audio.js';

test('ambient fixture produces an audible PCM WAV with quiet loop boundaries', async () => {
  const wav=await synthesizeDemo(4, 8000).arrayBuffer();
  const data=new DataView(wav);
  assert.equal(Buffer.from(wav).subarray(0,4).toString(),'RIFF');
  assert.equal(data.getUint32(24,true),8000);
  assert.equal(data.getUint32(40,true),64000);
  assert.equal(data.getInt16(44,true),0);
  assert.ok(Math.abs(data.getInt16(wav.byteLength-2,true))<10);
  assert.ok(Array.from({length:500},(_,index)=>Math.abs(data.getInt16(32000+index*2,true))).some(value=>value>1000));
});
