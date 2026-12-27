// Generates the original (royalty-free) illustrations in src/assets/img.
// Run: node scripts/gerar-imagens.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../src/assets/img/', import.meta.url));
for (const d of ['p', 'categorias', 'paises']) mkdirSync(raiz + d, { recursive: true });

const svg = (corpo, fundo = '#f7f3f1', vb = '0 0 200 200') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><rect width="100%" height="100%" fill="${fundo}"/>${corpo}</svg>\n`;
const salvar = (nome, conteudo) => writeFileSync(raiz + nome + '.svg', conteudo);
const sombra = (x = 100, rx = 60, y = 178) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="7" fill="#000" opacity=".12"/>`;

function garrafa(x, { vidro = '#2b0d16', capsula = '#801d4c', rotulo = '#f3ead8', texto = '', s = 1 } = {}) {
  return `<g transform="translate(${x} 176) scale(${s})">
<path d="M-9-152h18v34c0 14 17 18 17 40v72q0 6-6 6h-40q-6 0-6-6v-72c0-22 17-26 17-40z" fill="${vidro}"/>
<rect x="-10" y="-156" width="20" height="26" rx="3" fill="${capsula}"/>
<rect x="-26" y="-68" width="52" height="46" fill="${rotulo}"/>
<path d="M-18-58h36M-14-32h28" stroke="#801d4c" stroke-width="1.5"/>
<text x="0" y="-42" text-anchor="middle" font-family="Georgia,serif" font-size="${texto.length > 7 ? 8 : 10}" fill="#2b0d16">${texto}</text>
<path d="M-19-90v78" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".18"/></g>`;
}
const taca = (x, cor, s = 1) => `<g transform="translate(${x} 176) scale(${s})"><path d="M-22-92h44c4 30-6 46-22 46s-26-16-22-46z" fill="#fff" fill-opacity=".5" stroke="#8a8a8a" stroke-width="2"/><path d="M-21-70h42c-3 16-10 22-21 22s-18-6-21-22z" fill="${cor}"/><path d="M0-46V-3M-18-1h36" stroke="#8a8a8a" stroke-width="3" fill="none"/></g>`;

const furos = (lista) => lista.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.75}" fill="#c9921f" opacity=".55"/>`).join('');
const tabua = `<ellipse cx="100" cy="150" rx="88" ry="30" fill="#9a6a3c"/><ellipse cx="100" cy="145" rx="88" ry="30" fill="#b9854f"/>`;
const cunha = (cor, topo, comFuros) => `${tabua}<path d="M35 105 155 70l20 35z" fill="${topo}"/><path d="M35 105h140v40H35z" fill="${cor}"/>${comFuros ? furos([[60, 128, 9], [100, 118, 6], [130, 132, 11], [160, 120, 7], [125, 90, 7]]) : ''}`;
const roda = (cor, casca) => `${tabua}<path d="M40 90v40c0 12 27 21 60 21s60-9 60-21V90z" fill="${casca}"/><ellipse cx="100" cy="90" rx="60" ry="21" fill="${cor}"/><path d="M100 90l52-10v42l-52 22z" fill="${cor}" stroke="${casca}" stroke-width="2"/>`;
const fatias = (cor) => tabua + [0, 1, 2, 3, 4].map((i) => `<path d="M${40 + i * 20} ${132 - i * 3}q10-45 55-35l-8 30q-28-6-47 5z" fill="${cor}" stroke="#c9a227" stroke-width="1.5"/>`).join('');
const ralado = (cor) => tabua + `<path d="M45 145q20-65 55-65t55 65z" fill="${cor}"/>` + Array.from({ length: 70 }, (_, i) => `<path d="M${62 + ((i * 37) % 76)} ${102 + ((i * 23) % 40)}l${(i % 3) * 5 - 5} 7" stroke="#d9b34a" stroke-width="2.500" stroke-linecap="round"/>`).join('');
const bolas = () => `<path d="M30 112h140c0 36-30 56-70 56s-70-20-70-56z" fill="#b9854f"/>` + [[65, 105], [100, 100], [135, 105], [82, 85], [118, 85], [100, 118]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="22" fill="#fffdf6" stroke="#ddd5c0" stroke-width="2"/>`).join('') + `<path d="M100 68q18-26 36-14q-14 22-36 14z" fill="#3f8f3f"/>`;

const pote = (conteudo, tampa, texto) => `${sombra(100, 55)}<rect x="52" y="60" width="96" height="116" rx="18" fill="${conteudo}"/><rect x="60" y="40" width="80" height="26" rx="5" fill="${tampa}"/><rect x="62" y="98" width="76" height="46" rx="4" fill="#f7efe0"/><text x="100" y="126" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#471222">${texto}</text><path d="M62 74v18" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/>`;

const faca = (x, a, ponta) => `<g transform="translate(${x} 100) rotate(${a})"><rect x="-8" y="10" width="16" height="70" rx="8" fill="#8a5a30"/><path d="${ponta}" fill="#c9ced3" stroke="#8d949b" stroke-width="2"/></g>`;
const LAMINA = 'M-7 12V-55q18 5 14 45v22z';
const GARFO = 'M-9 12V-55l7 30h4l7-30v67z';

const P = {};
// cheeses
P['mussarela-argentina'] = fatias('#fbeaa6');
P['cheddar-ingles'] = cunha('#f0901e', '#f7a93b', false);
P['mussarela-cabra-ralada'] = ralado('#fbf0c4');
P['emmental-argentino'] = cunha('#f4c63d', '#fadc6b', true);
P['brie-alemao'] = cunha('#f5e6b8', '#fdfaf0', false);
P['gouda'] = roda('#f6c954', '#a8321f');
P['fermentado-2-anos'] = roda('#eed58a', '#8a6a2f');
P['mussarela-bufala'] = bolas();
P['reune-11'] = cunha('#efe9d8', '#fffdf6', false);
P['minas-bufala'] = roda('#fffdf4', '#e8e0c8');
P['seulement'] = bolas();
P['tempere'] = bolas() + [[70, 98], [128, 98], [100, 110]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#d93a2b"/>`).join('');
P['minas-zero-lactose'] = roda('#fffef8', '#d9e4d0');
P['parmesao-zero-lactose'] = cunha('#e9c670', '#f3da95', false);

// wines: [glass, capsule, label text]
const tinto = '#2b0d16';
const vinhos = {
  'paz-en-el-cielo': [tinto, '#801d4c', 'PAZ'], bodegas: [tinto, '#5a1020', 'BODEGAS'], amontillado: ['#6b4310', '#222', 'AMONTILLADO'],
  'chateau-baret': ['#1d1a12', '#8b1a1a', 'CHÂTEAU'], 'san-marzano': ['#161616', '#161616', 'MARZANO'], 'monte-das-talhas': [tinto, '#161616', 'TALHAS'],
  miolo: [tinto, '#161616', 'MIOLO'], 'pera-doce': ['#3a2408', '#c9a227', 'PÊRA'], 'pera-doce-regional': [tinto, '#161616', 'PÊRA'],
  freixenet: ['#e7778f', '#c2185b', 'FREIXENET'], abanico: ['#ee9a9a', '#b08d3f', 'ABANICO'], 'trapiche-astica': ['#ea7f6c', '#d9d2c5', 'ASTICA'],
  wild: ['#f2b7a0', '#b08d3f', 'WILD'], 'somm-rose': ['#d94a5c', '#d96c86', 'SOMM'], 'salton-lunae': ['#f4b9b4', '#e7a0a0', 'LUNAE'],
  zanotto: ['#c73a52', '#eee', 'ZANOTTO'], 'tinto-dragao': [tinto, '#8b1a1a', 'DRAGÃO'], 'luiz-argenta': ['#14141c', '#14141c', 'ARGENTA'],
  'chateau-durfort': [tinto, '#1d1a12', 'DURFORT'],
};
for (const [id, [vidro, capsula, texto]] of Object.entries(vinhos)) {
  P[id] = sombra() + garrafa(82, { vidro, capsula, texto }) + taca(142, vidro === tinto || vidro.startsWith('#1') ? '#6d1230' : vidro);
}

// kits
const trio = (cores, textos = ['', '', '']) => sombra(100, 90) + [52, 148, 100].map((x, i) => garrafa(x, { capsula: cores[i], texto: textos[i], s: x === 100 ? 1 : 0.9 })).join('');
P['kit-tres-paises'] = trio(['#c9a227', '#8b1a1a', '#161616'], ['PT', 'AR', 'IT']);
P['kit-suave'] = trio(['#801d4c', '#801d4c', '#c9a227']);
P['kit-deguste'] = trio(['#161616', '#161616', '#161616']);
P['kit-expedicion'] = trio(['#c9a227', '#c9a227', '#c9a227'], ['LESTR.', 'LESTR.', 'LESTR.']);
P['kit-marche'] = trio(['#161616', '#c9752b', '#8b1a1a']);
P['kit-carolina'] = sombra(100, 85) + `<rect x="78" y="34" width="98" height="142" rx="4" fill="#d9b7a8"/><text x="127" y="56" text-anchor="middle" font-family="Georgia,serif" font-size="12" letter-spacing="2" fill="#471222">CAROLINA</text>` + garrafa(62, { capsula: '#8b1a1a', texto: 'RESERVA' }) + taca(132, '#6d1230', 1.1);

// jams and sweets
P['geleia-syrah'] = pote('#3b1330', '#b08d3f', 'Syrah');
P['geleia-carmenere'] = pote('#4a1228', '#8a5a30', 'Carménère');
P['geleia-pinot'] = pote('#6b1d3a', '#c9b79c', 'Pinot Noir');
P['doce-queijo'] = pote('#f3e3a8', '#801d4c', 'Doce de queijo');
P['doce-leite-cabra'] = pote('#b87333', '#5a3a1a', 'Doce de leite');
P['sagu'] = sombra() + `<path d="M36 90h128c0 45-28 70-64 70s-64-25-64-70z" fill="#eee" stroke="#aaa" stroke-width="3"/><path d="M100 160v14M70 176h60" stroke="#aaa" stroke-width="4"/>` + Array.from({ length: 60 }, (_, i) => `<circle cx="${52 + ((i * 29) % 96)}" cy="${88 + ((i * 17) % 34)}" r="8" fill="${i % 3 ? '#7a1030' : '#991b3f'}"/>`).join('');

// spirits
P['vodka-rose'] = sombra() + garrafa(100, { vidro: '#f2a7ab', capsula: '#eee', texto: 'VODKA' });
P['licor-chocolate'] = sombra() + garrafa(100, { vidro: '#5a321c', capsula: '#c9a227', texto: 'CHOCOLATE' });
P['sheridan'] = sombra() + `<path d="M62 176v-78q0-30 26-36V30h24v32q26 6 26 36v78z" fill="#161616"/><path d="M62 176v-78q0-30 26-36V30h12v146z" fill="#f1e6cf"/><rect x="62" y="118" width="76" height="26" fill="#161616" stroke="#c9a227"/><text x="100" y="135" text-anchor="middle" font-family="Georgia,serif" font-size="12" fill="#e8d18a">SHERIDAN</text>`;
P['jack-daniels'] = sombra() + `<rect x="62" y="68" width="76" height="108" rx="8" fill="#4a2408"/><rect x="86" y="28" width="28" height="44" fill="#4a2408"/><rect x="84" y="24" width="32" height="18" fill="#111"/><rect x="62" y="96" width="76" height="62" fill="#111"/><text x="100" y="122" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="#fff">JACK</text><text x="100" y="142" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#fff">DANIEL’S</text>`;
P['kit-gin'] = sombra(100, 80) + `<path d="M30 100 45 40h110l15 60z" fill="#3a2414"/>` + [68, 100, 132].map((x, i) => garrafa(x, { vidro: ['#c96f5a', '#5c8a73', '#4c6d91'][i], capsula: '#8a5a30', texto: 'GIN', s: 0.55 })).join('') + `<path d="M30 150h140v28H30z" fill="#4a3020"/>`;
P['southern-comfort'] = sombra() + garrafa(100, { vidro: '#9a4f12', capsula: '#111', rotulo: '#111', texto: '' });

// accessories
P['tacas-cristal'] = sombra(100, 75) + taca(65, '#e8d58a', 1.3) + taca(135, '#e8d58a', 1.3);
P['kit-aco'] = sombra(100, 75) + `<rect x="35" y="30" width="130" height="146" rx="6" fill="#2b2b2b"/>` + [62, 100, 138].map((x, i) => `<rect x="${x - 7}" y="${55 + i * 8}" width="14" height="${90 - i * 12}" rx="7" fill="#c9ced3"/><circle cx="${x}" cy="${55 + i * 8}" r="11" fill="#aab0b6"/>`).join('');
P['suporte-garrafa'] = sombra(100, 80) + `<path d="M50 176h100l-20-20H70z" fill="#8a5a30"/><path d="M100 160 130 70" stroke="#8a5a30" stroke-width="14"/><g transform="translate(125 75) rotate(62) translate(-100 -90)">${garrafa(100, { s: 0.85 })}</g>`;
P['tabua-kit'] = `<circle cx="100" cy="100" r="80" fill="#c99a62"/><circle cx="100" cy="100" r="68" fill="none" stroke="#a5743f" stroke-width="3"/>` + faca(72, -30, LAMINA) + faca(128, 30, GARFO);
P['faca-inox'] = sombra() + faca(100, 15, 'M-10 12V-65q8-18 14 0l8-12q8 14-4 30v59z') + `<circle cx="101" cy="68" r="6" fill="#f7f3f1"/><circle cx="105" cy="92" r="6" fill="#f7f3f1"/>`;
P['kit-facas'] = sombra(100, 75) + faca(60, -12, LAMINA) + faca(100, 0, GARFO) + faca(140, 12, LAMINA);

for (const [id, corpo] of Object.entries(P)) salvar('p/' + id, svg(corpo));

// categories
salvar('categorias/queijos', svg(P['emmental-argentino'], '#4a3524'));
salvar('categorias/vinhos', svg(P['paz-en-el-cielo'], '#4a4a52'));
salvar('categorias/doces', svg(P['sagu'], '#e9d8c4'));
salvar('categorias/destilados', svg(P['kit-gin'], '#2f4558'));
salvar('categorias/acessorios', svg(P['tabua-kit'], '#5a3f2b'));

// regions: flag colours behind a simple landmark
const bandeira = (cores) => `<g transform="translate(14 14)">${cores.map((c, i) => `<rect x="${i * 16}" width="16" height="32" fill="${c}"/>`).join('')}<rect width="${cores.length * 16}" height="32" fill="none" stroke="#fff" stroke-width="2"/></g>`;
const chao = `<rect y="165" width="200" height="35" fill="#1d2b3a"/>`;
const torre = `<path d="M92 40h16l8 55h10v8h-8l22 62h-20q-20-40-40 0H60l22-62h-8v-8h10z" fill="#3b2a20"/>`;
const coliseu = `<path d="M30 165V80q70-30 140 0v85z" fill="#d9a066"/>` + [100, 132].map((y) => [45, 72, 99, 126, 153].map((x) => `<path d="M${x - 8} ${y + 20}v-14a8 8 0 0 1 16 0v14z" fill="#5a3418"/>`).join('')).join('');
const casas = (cores) => cores.map((c, i) => `<rect x="${20 + i * 33}" y="${90 + (i % 2) * 20}" width="30" height="${75 - (i % 2) * 20}" fill="${c}"/><path d="M${18 + i * 33} ${90 + (i % 2) * 20}l17-16 17 16z" fill="#8b3a2a"/><rect x="${30 + i * 33}" y="${120 + (i % 2) * 10}" width="10" height="14" fill="#2b3a4a"/>`).join('');
const montes = `<path d="M0 165 55 70l35 55 30-70 80 110z" fill="#4f6d7a"/><path d="M55 70l13 21h-25zM120 55l20 27h-32z" fill="#fff"/>`;
const vinhas = `<path d="M0 120q100-50 200 0v45H0z" fill="#5c8a3a"/>` + [0, 1, 2, 3, 4, 5].map((i) => `<path d="M100 105 ${i * 40} 165" stroke="#3d6326" stroke-width="5"/>`).join('') + `<circle cx="150" cy="55" r="20" fill="#ffd166"/>`;
const paises = {
  franca: ['#8fb8de', torre, ['#0055a4', '#fff', '#ef4135']],
  italia: ['#f2b880', coliseu, ['#009246', '#fff', '#ce2b37']],
  portugal: ['#a9d6e5', casas(['#e9c46a', '#e76f51', '#f4f1de', '#2a9d8f', '#f4a261']), ['#046a38', '#da291c', '#da291c']],
  espanha: ['#ffd6a5', casas(['#fff', '#f4f1de', '#e9c46a', '#fff', '#f4f1de']), ['#aa151b', '#f1bf00', '#aa151b']],
  argentina: ['#bde0fe', montes, ['#74acdf', '#fff', '#74acdf']],
  chile: ['#cdb4db', montes, ['#0039a6', '#fff', '#d52b1e']],
  brasil: ['#bfe3ff', vinhas, ['#009b3a', '#ffdf00', '#009b3a']],
};
for (const [id, [ceu, desenho, cores]] of Object.entries(paises)) salvar('paises/' + id, svg(desenho + chao + bandeira(cores), ceu));

// home banner and PIX mark
salvar('banner', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 380"><rect width="800" height="380" fill="#000"/>
<g transform="translate(190 150) rotate(24)"><path d="M-105-90h210c18 130-30 205-105 205S-123 40-105-90z" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="4"/><path d="M0 115v120M-70 238h140" stroke="#fff" stroke-opacity=".45" stroke-width="6"/></g>
<path d="M95 165q55 35 110-5t105-5c-12 70-55 105-110 105-48 0-92-32-105-95z" fill="#b00f1e"/>
<path d="M262 0c-5 70-35 120-55 175" stroke="#d3182a" stroke-width="13" fill="none" stroke-linecap="round"/>
<g fill="#fff"><circle cx="240" cy="130" r="5"/><circle cx="175" cy="120" r="3"/><circle cx="255" cy="155" r="3"/></g></svg>\n`);
salvar('pix', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g fill="none" stroke="#32bcad" stroke-width="7" stroke-linejoin="round"><path d="M17 17 32 4l15 13M17 47l15 13 15-13M17 17 4 32l13 15h6l9-10 9 10h6l13-15-13-15h-6l-9 10-9-10z"/></g></svg>\n`);
console.log(Object.keys(P).length + ' products illustrated');
