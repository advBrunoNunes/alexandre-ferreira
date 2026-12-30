/* Gera o PDF da ficha dentro do próprio aparelho, sem biblioteca e sem enviar nada para fora.
   Usa as fontes padrão do PDF (Helvetica), que todo leitor já tem. */
(function(){
"use strict";
const NORMAL="278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584".split(",").map(Number);
const NEGRITO="278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584".split(",").map(Number);
/* caracteres do Windows-1252 que ficam fora do Latin-1 */
const EXTRA={"€":128,"‚":130,"ƒ":131,"„":132,"…":133,"†":134,"‡":135,"‰":137,"Š":138,"‹":139,"Œ":140,"Ž":142,"‘":145,"’":146,"“":147,"”":148,"•":149,"–":150,"—":151,"™":153,"š":154,"›":155,"œ":156,"ž":158,"Ÿ":159};
/* sinais sem letra no PDF: vira o equivalente escrito, para "10‑12" não sair como "1012" */
const TROCA={"\u2010":"-","\u2011":"-","\u2212":"-","\u2015":"—","\u2044":"/","\u2215":"/","→":"->","➜":"->","➡":"->","←":"<-","⬅":"<-","↑":"(sobe)","↓":"(desce)","≥":">=","≤":"<=","≠":"diferente de","≈":"~","∞":"sem limite","′":"'","″":'"',"✓":"ok","✔":"ok","✅":"ok","☑":"ok","✗":"x","✘":"x","❌":"x","✖":"x","●":"•","▪":"•","◦":"•","►":"•","▶":"•"};
const serve=c=>{const n=c.codePointAt(0);return n===10||(n>=32&&n<127)||(n>=160&&n<256&&n!==173)||!!EXTRA[c]};
const letra=c=>serve(c)?c:TROCA[c]!==undefined?TROCA[c]:/\s/.test(c)?" ":Array.from(c.normalize("NFKD")).map(x=>serve(x)?x:TROCA[x]||"").join("");
const limpar=t=>Array.from(String(t==null?"":t).normalize("NFC")).map(letra).join("");
const LARGOS={"…":1000,"—":1000,"™":1000,"‰":1000,"Æ":1000,"Œ":1000,"œ":944,"æ":889,"¼":834,"½":834,"¾":834,"Ø":778,"©":737,"®":737,"ø":611,"ß":611,"¿":611,"×":584,"÷":584,"±":584,"¬":584,"“":500,"”":500,"„":500,"°":400,"ª":370,"º":365,"•":350,"·":333,"¹":333,"²":333,"³":333,"¡":333,"‹":333,"›":333,"‘":278,"’":278,"‚":278};
const largura=(t,tam,neg)=>{const tab=neg?NEGRITO:NORMAL;let s=0;for(const c of t){const b=c.normalize("NFD").charCodeAt(0);s+=LARGOS[c]||(b>=32&&b<127?tab[b-32]:556)}return s*tam/1000};
/* a palavra que não cabe quebra primeiro no hífen ou na barra ("DROP-SET"); só depois no meio */
function quebrar(texto,max,tam,neg){const saida=[];
  for(const par of limpar(texto).split("\n")){let linha="";
    for(let p of par.split(/\s+/).filter(Boolean)){
      const junta=linha?linha+" "+p:p;
      if(largura(junta,tam,neg)<=max){linha=junta;continue}
      if(linha){saida.push(linha);linha=""}
      while(largura(p,tam,neg)>max&&p.length>1){let i=p.length-1;while(i>1&&largura(p.slice(0,i),tam,neg)>max)i--;
        for(let k=i;k>1;k--)if(/[-\/–]/.test(p[k-1])){i=k;break}
        saida.push(p.slice(0,i));p=p.slice(i)}
      linha=p}
    saida.push(linha)}
  return saida}
/* texto de uma célula: se uma palavra não cabe na coluna, diminui a letra dessa célula, até 70% */
function celula(texto,max,tam,neg,menor=0.7){
  const maior=Math.max(0,...limpar(texto).replace(/[-\/–]/g,"$& ").split(/\s+/).map(p=>largura(p,tam,neg)));let corpo=tam;
  if(maior>max){const c=Math.floor(tam*max/maior*100)/100;if(c>=Math.max(6,tam*menor))corpo=c}
  return{corpo,linhas:quebrar(texto,max,corpo,neg)}}
const hexa=t=>{let s="";for(const c of t){const n=EXTRA[c]||c.charCodeAt(0);s+=(n<256?n:63).toString(16).padStart(2,"0")}return "<"+s+">"};
const rgb=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(" ");
const data=d=>d?d.split("-").reverse().join("/"):"";

function imagem(src){return new Promise(ok=>{if(!src)return ok(null);const im=new Image();
  im.onload=()=>{try{const m=Math.min(1,600/Math.max(im.width,im.height)),c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(im.width*m));c.height=Math.max(1,Math.round(im.height*m));
    const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
    const b=atob(c.toDataURL("image/jpeg",0.9).split(",")[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
    ok({w:c.width,h:c.height,bytes:u})}catch(e){ok(null)}};
  im.onerror=()=>ok(null);im.src=src})}

const ESTILOS={
  classico:{nome:"Clássico",fundo:"#ffffff",faixa:"#111827",titulo:"#ffffff",filete:"#111827",th:"#f3f4f6",tht:"#111827",linha:"#ffffff",zebra:"#ffffff",rt:"#111827",tx:"#111827",borda:"#9ca3af"},
  dourado:{nome:"Preto e dourado",fundo:"#ffffff",faixa:"#0b0b0d",titulo:"#f0c864",filete:"#d4a63c",th:"#1d1a12",tht:"#f0c864",linha:"#ffffff",zebra:"#fbf5e6",rt:"#111827",tx:"#111827",borda:"#d9c48a"},
  compacto:{nome:"Compacto (menos folhas)",fundo:"#ffffff",faixa:null,titulo:"#111827",filete:"#111827",th:"#e5e7eb",tht:"#111827",linha:"#ffffff",zebra:"#f7f7f8",rt:"#111827",tx:"#111827",borda:"#c4c8ce",junto:true},
  ficha:{nome:"Cores da ficha"}};
const COLUNAS=[["n","Nº",5],["g","Grupo",11],["ex","Exercício",23],["s","Séries",7],["r","Reps",9],["c","Carga",9],["d","Descanso",10],["o","Observações",21]];
const LETRAS={pequena:8,normal:10,grande:12.5};

async function gerar(F,op){
  let E=ESTILOS[op.estilo]||ESTILOS.classico;
  if(op.estilo==="ficha"){const t=F.theme;E={fundo:t.bg,faixa:t.band,titulo:t.bandt,filete:t.band,th:t.th,tht:t.tht,linha:t.rb,zebra:t.rb,rt:t.rt,tx:t.tx,borda:"#9ca3af"}}
  const deitada=op.folha==="deitada",W=deitada?841.89:595.28,H=deitada?595.28:841.89,M=28,util=W-2*M;
  const tam=LETRAS[op.letra]||LETRAS.normal,entre=tam*1.25,junto=!!E.junto,folga=junto?3:5;
  const imgs=[await imagem(F.semLogo?"":F.logo),await imagem(F.logo2)];
  const paginas=[];let ops,y;
  /* y cresce para baixo; o PDF conta de baixo para cima, por isso H - y */
  const ret=(x,yy,w,h,cor)=>ops.push(rgb(cor)+" rg "+[x,H-yy-h,w,h].map(v=>v.toFixed(2)).join(" ")+" re f");
  const traco=(x1,y1,x2,y2,cor,esp)=>ops.push(rgb(cor)+" RG "+(esp||0.6)+" w "+x1.toFixed(2)+" "+(H-y1).toFixed(2)+" m "+x2.toFixed(2)+" "+(H-y2).toFixed(2)+" l S");
  const escreve=(t,x,base,corpo,neg,cor)=>{if(t)ops.push("BT /F"+(neg?2:1)+" "+corpo+" Tf "+rgb(cor)+" rg "+x.toFixed(2)+" "+(H-base).toFixed(2)+" Td "+hexa(t)+" Tj ET")};
  const logo=(i,x,yy,maxW,maxH,aDireita)=>{const im=imgs[i];if(!im)return 0;const k=Math.min(maxW/im.w,maxH/im.h),w=im.w*k,h=im.h*k,px=aDireita?x-w:x;
    ret(px-2,yy-2,w+4,h+4,"#ffffff");ops.push("q "+w.toFixed(2)+" 0 0 "+h.toFixed(2)+" "+px.toFixed(2)+" "+(H-yy-h).toFixed(2)+" cm /I"+i+" Do Q");return w+4};
  function novaPagina(){ops=[];paginas.push(ops);if(E.fundo.toLowerCase()!=="#ffffff")ret(0,0,W,H,E.fundo);y=M}
  function cabecalho(){
    novaPagina();
    const alt=junto?46:Math.min(84,Math.max(56,(F.logoh||60)+14));
    if(E.faixa)ret(M,y,util,alt,E.faixa);
    const esq=logo(0,M+10,y+7,110,alt-14);logo(1,M+util-10,y+7,110,alt-14,true);
    const x=M+10+(esq?esq+10:0),meio=y+alt/2;
    escreve("FICHA DE TREINO",x,meio,junto?15:19,true,E.titulo);
    escreve("Musculação",x,meio+14,9,false,E.titulo);
    y+=alt;traco(M,y+1,M+util,y+1,E.filete,2);y+=junto?10:16;
  }
  const linhasCont=(()=>{const t="Cliente: "+(F.cliente||"")+"  ·  Personal: "+(F.personal||"")+(F.cref?" · CREF "+F.cref:"")+(F.inicio?"  ·  Início: "+data(F.inicio):"");
    return quebrar(t,util,9,false)})();
  function continuacao(){
    novaPagina();
    for(const l of linhasCont){y+=11;escreve(l,M,y,9,false,E.tx)}
    y+=4;traco(M,y,M+util,y,E.filete,1);y+=12;
  }
  const cabe=h=>y+h<=H-M;
  function campos(){
    const lista=[["Cliente",F.cliente],["Personal / professor",F.personal],["CREF",F.cref],["Academia",F.academia],["Objetivo",F.objetivo],["Início",data(F.inicio)],["Reavaliação",data(F.reavaliacao)]].filter(c=>!junto||c[1]);
    const n=deitada||junto?4:3,cw=(util-(n-1)*12)/n;
    for(let i=0;i<lista.length;i+=n){
      const grupo=lista.slice(i,i+n).map(c=>[c[0],quebrar(c[1]||"",cw,10,false)]),linhas=Math.max(1,...grupo.map(g=>g[1].length)),h=12+linhas*13+(junto?3:7);
      if(!cabe(h))continuacao();
      grupo.forEach((g,k)=>{const x=M+k*(cw+12);escreve(g[0].toUpperCase(),x,y+8,7,true,E.tx);g[1].forEach((l,j)=>escreve(l,x,y+21+j*13,10,false,E.tx));traco(x,y+12+linhas*13+2,x+cw,y+12+linhas*13+2,E.borda)});
      y+=h;
    }
    if(junto&&!F.obs)y+=8;
    if(!junto||F.obs){
      if(!cabe(30))continuacao();
      escreve("OBSERVAÇÕES GERAIS",M,y+8,7,true,E.tx);y+=10;
      for(const l of quebrar(F.obs||"",util,10,false)){if(!cabe(13))continuacao();y+=13;escreve(l,M,y-2,10,false,E.tx)}
      y+=4;traco(M,y,M+util,y,E.borda);y+=junto?10:16;
    }
  }
  const escolhidas=COLUNAS.filter(c=>c[0]==="ex"||(op.colunas||[]).includes(c[0]));
  const soma=escolhidas.reduce((t,c)=>t+c[2],0),cols=escolhidas.map(c=>({k:c[0],t:c[1],w:util*c[2]/soma}));
  const corpoTh=Math.min(tam-1.5,...cols.map(c=>(tam-1.5)*Math.min(1,(c.w-4)/largura(c.t,tam-1.5,true)))),altTh=corpoTh+10;
  function grade(yy,h){let x=M;for(const c of cols){traco(x,yy,x,yy+h,E.borda);x+=c.w}traco(x,yy,x,yy+h,E.borda);traco(M,yy,M+util,yy,E.borda);traco(M,yy+h,M+util,yy+h,E.borda)}
  function topoTabela(){ret(M,y,util,altTh,E.th);let x=M;for(const c of cols){escreve(c.t,x+3,y+altTh/2+corpoTh*0.35,+corpoTh.toFixed(2),true,E.tht);x+=c.w}grade(y,altTh);y+=altTh}
  const altTitulo=t=>quebrar(t,util,junto?11.5:14,true).length*(junto?14:18)+4;
  function titulo(t){for(const l of quebrar(t,util,junto?11.5:14,true)){y+=junto?14:18;escreve(l,M,y-4,junto?11.5:14,true,E.tx)}y+=4}
  const ALT_ASSINA=46;
  function assinaturas(){const w=(util-40)/2;y+=34;traco(M,y,M+w,y,E.tx);traco(M+util-w,y,M+util,y,E.tx);
    [["Assinatura do personal",M],["Assinatura do cliente",M+util-w]].forEach(([t,x])=>escreve(t,x+(w-largura(t,9,false))/2,y+11,9,false,E.tx));y+=12}

  cabecalho();campos();
  F.days.forEach((d,di)=>{
    /* linha mais alta que uma folha é dividida: nada pode passar da margem de baixo */
    const nomeDia=d.nome||"",livre=H-2*M-(linhasCont.length*11+16)-altTitulo(nomeDia+" (continuação)")-altTh-(junto?0:ALT_ASSINA)-2*folga,cabem=Math.max(1,Math.floor(livre/entre));
    const linhas=d.exs.flatMap((e,i)=>{const v={n:String(i+1),g:e.g,ex:e.n,s:e.s,r:e.r,c:e.c,d:e.d,o:e.o};
      const cel=cols.map(c=>{const x=celula(v[c.k]||"",c.w-6,tam,c.k==="ex",c.k==="g"?0.55:0.7),nb=x.linhas.length;if(c.k==="ex"&&e.rot){const m=celula(e.rot,c.w-6,x.corpo,false);x.linhas=x.linhas.concat(m.linhas)}return {...x,nb}}),total=Math.max(...cel.map(x=>x.linhas.length)),partes=[];
      for(let k=0;k<total;k+=cabem)partes.push({lig:e.lig,cab:e.cab&&!k,cel:cel.map(x=>({corpo:x.corpo,nb:x.nb-k,linhas:x.linhas.slice(k,k+cabem)})),h:Math.min(cabem,total-k)*entre+2*folga});
      return partes});
    /* exercícios ligados ficam juntos na mesma folha, quando cabem; o título acompanha o conjunto */
    const altBloco=i=>{let h=linhas[i].h,k=i+1;if(!linhas[i].cab)return h;while(k<linhas.length&&linhas[k].lig&&!linhas[k].cab)h+=linhas[k++].h;
      return h>livre?linhas[i].h:h+(!junto&&k===linhas.length?ALT_ASSINA:0)};
    if(di&&!junto)continuacao();
    const primeira=linhas.length?altBloco(0)+altTh:0,precisa=altTitulo(nomeDia)+primeira+(!junto&&linhas.length<2?ALT_ASSINA:0);
    if(!cabe(precisa))continuacao();
    titulo(nomeDia);
    if(linhas.length)topoTabela();
    linhas.forEach((l,i)=>{
      const extra=!junto&&i===linhas.length-1?ALT_ASSINA:0;
      if(!cabe(Math.max(altBloco(i),l.h+extra))){continuacao();titulo(nomeDia+" (continuação)");topoTabela()}
      ret(M,y,util,l.h,i%2?E.zebra:E.linha);
      let x=M;l.cel.forEach((c,k)=>{c.linhas.forEach((t,j)=>escreve(t,x+3,y+folga+tam*0.95+j*entre,c.corpo,cols[k].k==="ex"&&j<c.nb,E.rt));x+=cols[k].w});
      grade(y,l.h);if(l.lig)ret(M-5,y+(l.cab?3:0),3.5,l.h-(l.cab?3:0),"#d4a63c");y+=l.h;
    });
    if(junto)y+=10;else{if(!cabe(ALT_ASSINA))continuacao();assinaturas()}
  });
  if(junto){if(!cabe(ALT_ASSINA))continuacao();assinaturas()}
  /* explicação só dos métodos usados nesta ficha */
  const usados=[...new Set(F.days.flatMap(d=>d.exs.map(e=>e.m)).filter(m=>m&&op.metodos&&op.metodos[m]))];
  if(usados.length){const textos=usados.map(m=>quebrar(m+": "+op.metodos[m],util,10,false));
    y+=junto?10:18;if(!cabe(22+textos[0].length*13))continuacao();y+=16;escreve("Como fazer",M,y-3,12,true,E.tx);y+=4;
    for(const t of textos){if(!cabe(t.length*13+3))continuacao();for(const l of t){y+=13;escreve(l,M,y-2,10,false,E.tx)}y+=3}}

  return {blob:montar(paginas,imgs,W,H),paginas:paginas.length};
}

function montar(paginas,imgs,W,H){
  const partes=[],pos=[];let tam=0;
  const poe=x=>{const u=typeof x==="string"?Uint8Array.from(x,c=>c.charCodeAt(0)&255):x;partes.push(u);tam+=u.length};
  const obj=(n,dic,fluxo)=>{pos[n]=tam;poe(n+" 0 obj\n"+dic+"\n");if(fluxo){poe("stream\n");poe(fluxo);poe("\nendstream\n")}poe("endobj\n")};
  const usadas=imgs.map((im,i)=>im?{im,i}:null).filter(Boolean),base=5+usadas.length;
  poe("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n");
  obj(1,"<< /Type /Catalog /Pages 2 0 R >>");
  obj(2,"<< /Type /Pages /Count "+paginas.length+" /Kids ["+paginas.map((p,i)=>(base+i*2)+" 0 R").join(" ")+"] >>");
  obj(3,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  obj(4,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  usadas.forEach((u,k)=>obj(5+k,"<< /Type /XObject /Subtype /Image /Width "+u.im.w+" /Height "+u.im.h+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+u.im.bytes.length+" >>",u.im.bytes));
  const rec="<< /Font << /F1 3 0 R /F2 4 0 R >> /XObject << "+usadas.map((u,k)=>"/I"+u.i+" "+(5+k)+" 0 R").join(" ")+" >> >>";
  paginas.forEach((ops,i)=>{const n=base+i*2,c=ops.join("\n");
    obj(n,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources "+rec+" /Contents "+(n+1)+" 0 R >>");
    obj(n+1,"<< /Length "+c.length+" >>",c)});
  const xref=tam,total=base+paginas.length*2;
  poe("xref\n0 "+total+"\n0000000000 65535 f \n");
  for(let n=1;n<total;n++)poe(String(pos[n]).padStart(10,"0")+" 00000 n \n");
  poe("trailer\n<< /Size "+total+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
  return new Blob(partes,{type:"application/pdf"});
}

window.FichaPDF={gerar,ESTILOS,COLUNAS,LETRAS};
})();
