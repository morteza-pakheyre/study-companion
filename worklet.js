// collects microphone-free tab audio into 2048-sample blocks
class Tap extends AudioWorkletProcessor{
  constructor(){super();this.buf=new Float32Array(2048);this.n=0}
  process(inputs){
    const ch=inputs[0][0];
    if(ch)for(let i=0;i<ch.length;i++){this.buf[this.n++]=ch[i];if(this.n===2048){this.port.postMessage(this.buf.slice());this.n=0}}
    return true;
  }
}
registerProcessor('tap',Tap);
