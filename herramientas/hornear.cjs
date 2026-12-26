// node herramientas/hornear.cjs <ruta de lib.cjs> pista | fotos <ids>   (con npm run dev abierto)
const L=require(process.argv[2]),fs=require('fs');(async()=>{const que=process.argv[3],b=await L.abrir(9360,{w:1300,h:900});const guardar=(f,d)=>{if(!d?.startsWith?.('data:'))return console.log(f,d);const x=Buffer.from(d.split(',')[1],'base64');fs.writeFileSync(f,x);console.log(f,x.length)};
if(que==='pista'){await b.ir('http://localhost:5190/herramientas/pista.html');while(!await b.ev('!!window.listo'))await L.W(200);b.ev('hornear(1600,766,90).then(()=>window.fin=1)');while(!await b.ev('window.fin'))await L.W(1000);guardar('src/fondo/pista.webp',await b.ev('atlas()'))}
else for(const id of process.argv.slice(4)){await b.ir('about:blank');await b.ir('http://localhost:5190/?foto#'+id);for(let i=0;i<60;i++){await L.W(200);if(await b.ev('!!window.prueba?.modelo'))break}await L.W(300);guardar(`src/fotos/${id}.webp`,await b.ev('prueba.foto()'))}
console.log(b.logs);b.cerrar()})()
