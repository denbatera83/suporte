(function(){var A=window.DudaNativo;if(!A)return;
var fila={},seq=0;
function U(t){this.text=t||'';this.lang='pt-BR';this.rate=1;this.pitch=1;this.volume=1;this.voice=null;}
var voz={name:'Voz do celular (português)',lang:'pt-BR',localService:true,default:true,voiceURI:'android'};
var ss={speaking:false,pending:false,paused:false,onvoiceschanged:null,
 getVoices:function(){return [voz];},
 speak:function(u){var id='u'+(++seq);fila[id]=u;ss.speaking=true;try{A.falar(id,String(u.text||''),+u.rate||1,+u.pitch||1);}catch(e){window.__tts('end',id);}},
 cancel:function(){fila={};ss.speaking=false;try{A.calar();}catch(e){}},
 pause:function(){},resume:function(){},addEventListener:function(){},removeEventListener:function(){}};
window.__tts=function(tipo,id){var u=fila[id];if(!u)return;if(tipo==='start'){if(u.onstart)u.onstart({});}else{delete fila[id];if(!Object.keys(fila).length)ss.speaking=false;if(u.onend)u.onend({});}};
Object.defineProperty(window,'speechSynthesis',{value:ss,configurable:true,writable:true});
Object.defineProperty(window,'SpeechSynthesisUtterance',{value:U,configurable:true,writable:true});
var atual=null;
function R(){this.lang='pt-BR';this.interimResults=false;this.continuous=false;this.maxAlternatives=1;}
R.prototype.start=function(){var r=this;if(atual&&atual!==r)atual.abort();atual=r;r._ok=false;clearTimeout(r._t);r._t=setTimeout(function(){if(atual===r&&!r._ok){atual=null;try{A.cancelarOuvir();}catch(e){}if(r.onerror)r.onerror({error:'aborted'});if(r.onend)r.onend({});}},6000);A.ouvir();};
R.prototype.stop=function(){A.pararOuvir();};
R.prototype.abort=function(){var r=this;A.cancelarOuvir();if(atual===r){atual=null;setTimeout(function(){if(r.onend)r.onend({});},0);}};
window.__stt=function(tipo,txt){var r=atual;if(!r)return;
 if(tipo==='start'){r._ok=true;if(r.onstart)r.onstart({});}
 else if(tipo==='parcial'||tipo==='final'){r._ok=true;var fin=tipo==='final';if(!fin&&!r.interimResults)return;if(r.onresult)r.onresult({resultIndex:0,results:[{0:{transcript:txt,confidence:1},isFinal:fin,length:1}]});}
 else if(tipo==='erro'){if(r.onerror)r.onerror({error:txt});}
 else if(tipo==='fim'){atual=null;if(r.onend)r.onend({});}};
Object.defineProperty(window,'SpeechRecognition',{value:R,configurable:true,writable:true});
Object.defineProperty(window,'webkitSpeechRecognition',{value:R,configurable:true,writable:true});
try{Object.defineProperty(navigator,'wakeLock',{value:{request:function(){A.telaLigada(true);return Promise.resolve({release:function(){A.telaLigada(false);return Promise.resolve();}});}},configurable:true});}catch(e){}
})();
