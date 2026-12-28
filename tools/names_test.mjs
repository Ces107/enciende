// 200 names as people write them. In the first three answers in 95 of 100, or it fails.   node tools/names_test.mjs [folder of index.json and villages.json]
import fs from 'node:fs';
import { createRequire } from 'node:module';
const N = createRequire(import.meta.url)('../site/names.js');
const DIR = process.argv[2] || process.env.USERPROFILE + '/IdeaProjects/plusUltra/state/bigidea/round-2/town/pack/';
// what is typed > the place (its name, or a part of it, in the list); «name [council]» a village of that council
const L = `cudillero > Cudillero
villafranca bierso > Villafranca del Bierzo
villafranca bierzo > Villafranca del Bierzo
yanes > Llanes
san vicente barquera > San Vicente de la Barquera
navalmoral mata > Navalmoral de la Mata
aldea rey > Aldea del Rey
CUDILLERO > Cudillero
cudilero > Cudillero
Cudillero asturias > Cudillero
sta cruz de tenerife > Santa Cruz de Tenerife
Sta. Cruz de la Zarza > Santa Cruz de la Zarza
sto domingo de la calzada > Santo Domingo de la Calzada
sto. domingo de silos > Santo Domingo de Silos
villanueva de la cañda > Villanueva de la Cañada
villanueva de la canada > Villanueva de la Cañada
vva de la serena > Villanueva de la Serena
mostoles madrid > Móstoles
mostoles > Móstoles
la coruña > A Coruña
coruña > A Coruña
la coruna > A Coruña
lerida > Lleida
gerona > Girona
orense > Ourense
fuenterrabia > Hondarribia
mondragon > Mondragón
vergara > Bergara
san sebastian > San Sebastián
donosti > Donostia
vitoria > Vitoria
gasteiz > Vitoria
pamplona > Pamplona
iruña > Pamplona
elche > Elx
elx > Elx
alcoy > Alcoi
denia > Dénia
javea > Xàbia
xabia > Xàbia
jativa > Xàtiva
xativa > Xàtiva
sagunto > Sagunt
villajoyosa > Vila Joiosa
la vila joiosa > Vila Joiosa
calpe > Calp
burriana > Borriana
castellon > Castelló de la Plana
castellon de la plana > Castelló de la Plana
onteniente > Ontinyent
alcira > Alzira
benicasim > Benicàssim
peniscola > Peñíscola
peñiscola > Peñíscola
morella > Morella
sangenjo > Sanxenxo
sanxenxo > Sanxenxo
sanxenjo > Sanxenxo
poyo > Poio
la guardia pontevedra > A Guarda
a guarda > A Guarda
villagarcia de arosa > Vilagarcía de Arousa
vilagarcia > Vilagarcía de Arousa
rianjo > Rianxo
noya > Noia
carballino > Carballiño
el grove > Grove
o grove > Grove
puebla del caramiñal > Pobra do Caramiñal
finisterre > Fisterra
fisterra > Fisterra
muros > Muros
mellid > Melide
ribadeo > Ribadeo
mondoñedo > Mondoñedo
monforte > Monforte de Lemos
monforte de lemos > Monforte de Lemos
allariz > Allariz
puentedeume > Pontedeume
las rozas > Rozas de Madrid
rozas, las > Rozas de Madrid
rozas de madrid (las) > Rozas de Madrid
alcala de henares > Alcalá de Henares
alcala henares > Alcalá de Henares
san lorenzo del escorial > San Lorenzo de El Escorial
el escorial > El Escorial
chinchon > Chinchón
xinxon > Chinchón
navalcarnero > Navalcarnero
buitrago > Buitrago del Lozoya
rascafria > Rascafría
patones > Patones
torrelaguna > Torrelaguna
aranjuez > Aranjuez
toledo > Toledo
talavera > Talavera de la Reina
consuegra > Consuegra
oropesa toledo > Oropesa
almagro > Almagro
valdepeñas > Valdepeñas
baldepeñas > Valdepeñas
villanueva de los infantes > Villanueva de los Infantes
tomelloso > Tomelloso
cuenca > Cuenca
belmonte, cuenca > Belmonte
belmonte de miranda > Belmonte de Miranda
albarracin > Albarracín
albarrazin > Albarracín
teruel > Teruel
calatayud > Calatayud
ejea > Ejea de los Caballeros
exea de los caballeros > Ejea de los Caballeros
jaca > Jaca
ainsa > Aínsa
barbastro > Barbastro
sos del rey catolico > Sos del Rey Católico
tarazona > Tarazona
tarazona de la mancha > Tarazona de la Mancha
fuente obejuna > Fuente Obejuna
fuenteovejuna > Fuente Obejuna
fuenteobejuna > Fuente Obejuna
priego de cordoba > Priego de Córdoba
lucena > Lucena
cabra > Cabra
baena > Baena
montilla > Montilla
ecija > Écija
esija > Écija
osuna > Osuna
carmona > Carmona
utrera > Utrera
el puerto de santa maria > Puerto de Santa María
puerto de sta maria > Puerto de Santa María
jerez > Jerez de la Frontera
xerez de la frontera > Jerez de la Frontera
vejer > Vejer de la Frontera
bejer de la frontera > Vejer de la Frontera
zahara de la sierra > Zahara
grazalema > Grazalema
ronda > Ronda
antequera > Antequera
nerja > Nerja
nerga > Nerja
frigiliana > Frigiliana
setenil > Setenil de las Bodegas
mojacar > Mojácar
nijar > Níjar
ubeda > Úbeda
baeza > Baeza
cazorla > Cazorla
guadix > Guadix
trevelez > Trevélez
capileira > Capileira
caceres > Cáceres
trujillo > Trujillo
truxillo > Trujillo
guadalupe > Guadalupe
plasencia > Plasencia
jarandilla > Jarandilla de la Vera
merida > Mérida
zafra > Zafra
llerena > Llerena
yerena > Llerena
olivenza > Olivenza
villanueva, badajoz > Villanueva de la Serena
salamanca > Salamanca
ciudad rodrigo > Ciudad Rodrigo
cd rodrigo > Ciudad Rodrigo
la alberca > La Alberca
bejar > Béjar
segovia > Segovia
sepulveda > Sepúlveda
sepulbeda > Sepúlveda
pedraza > Pedraza
cuellar > Cuéllar
avila > Ávila
arevalo > Arévalo
soria > Soria
el burgo de osma > Burgo de Osma
covarrubias > Covarrubias
cobarrubias > Covarrubias
lerma > Lerma
frias > Frías
aguilar de campoo > Aguilar de Campoo
aguilar de campo > Aguilar de Campoo
astorga > Astorga
ponferrada > Ponferrada
villafranca del bierzo > Villafranca del Bierzo
la bañeza > La Bañeza
la baneza > La Bañeza
puebla de sanabria > Puebla de Sanabria
toro > Toro
llanes > Llanes
yanes > Llanes
cangas de onis > Cangas de Onís
cangas del narcea > Cangas del Narcea
ribadesella > Ribadesella
panes > Peñamellera Baja
luarca > Valdés
gijon > Gijón
xixon > Gijón
santillana > Santillana del Mar
potes > Potes
san vicente de la barquera > San Vicente de la Barquera
s. vicente de la barquera > San Vicente de la Barquera
castro urdiales > Castro-Urdiales
bilbao > Bilbao
guernica > Gernika
lequeitio > Lekeitio
bermeo > Bermeo
guecho > Getxo
zarauz > Zarautz
azpeitia > Azpeitia
llodio > Laudio
laguardia > Laguardia
haro > Haro
olite > Olite
estella > Estella
figueras > Figueres
sant cugat > Sant Cugat del Vallès
san cugat del valles > Sant Cugat del Vallès
vich > Vic
viella > Vielha
ibiza > Eivissa
mahon > Maó
ciudadela > Ciutadella
soller > Sóller
pollensa > Pollença
la laguna > San Cristóbal de La Laguna
garachico > Garachico
teror > Teror
almonte > Almonte
el rocio > El Rocío [Almonte]
bolonia, cadiz > Bolonia [Tarifa]
santiago > Santiago de Compostela
santiago de compostela > Santiago de Compostela`.split('\n').map((x) => x.split(' > '));
const book = N.book(async (f) => JSON.parse(fs.readFileSync(DIR + f)));
await book.villages();
let good = 0, first = 0, worst = 0;
for (const [q, want] of L) {
  const t0 = performance.now(), r = await book.find(q), ms = performance.now() - t0, m = want.match(/^(.+?)(?: \[(.+)\])?$/);
  const is = (t) => (m[2] ? !!t.of && t.name === m[1] && t.ofName === m[2] : !t.of && (' ' + N.flat(t.name) + ' ').includes(' ' + N.flat(m[1]) + ' '));
  const at = r.findIndex(is);
  worst = Math.max(worst, ms); first += at === 0; good += at >= 0 && at < 3;
  if (at < 0 || at > 2) console.log('  %s > %s: %s', q, want, r.slice(0, 4).map((t) => N.said(t, q).join(', ')).join(' ; '));
}
console.log('%d names: %d in the first three (%s %%), %d the first; the slowest %d ms', L.length, good, (good / L.length * 100).toFixed(1), first, worst);
for (const q of ['zzxqw', 'aaaaaaaaaa', 'qwerty']) if (!(await book.find(q)).length) { console.log('  nothing at all for', q); process.exitCode = 1; }
if (good / L.length < 0.95) process.exitCode = 1;
