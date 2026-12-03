// Guarda-roupa de DEMONSTRAÇÃO. Toda peça leva demo: true, aparece com o selo "Demo" e sai em Configurações.
import { MODEL } from './catalog.js';

// molde, nome, material, estilos, ocasiões, [cor, cor2, estampa]
const ROWS = [
  ['raglan-santa', 'Raglan estampada', 'Algodão', 'casual urbano criativo', 'faculdade conforto viagem', null, null, 'estampado'],
  ['camiseta', 'Camiseta branca', 'Algodão', 'casual classico', 'faculdade conforto viagem esporte', '#f7f5f3'],
  ['canelada', 'Canelada preta', 'Canelado', 'casual elegante urbano', 'faculdade trabalho jantar encontro'],
  ['decote', 'Blusa de cetim lilás', 'Cetim', 'elegante romantico', 'jantar encontro festa', '#a98be0'],
  ['camisa-listrada', 'Camisa listrada vinho', 'Algodão', 'classico elegante', 'trabalho jantar', null, null, 'listrado'],
  ['moletom', 'Moletom lavanda', 'Moletom', 'casual esportivo', 'conforto faculdade viagem'],
  ['regata', 'Regata rosada', 'Algodão', 'casual esportivo', 'esporte conforto viagem'],
  ['bomber', 'Bomber violeta', 'Nylon', 'urbano criativo', 'faculdade encontro festa'],
  ['jaqueta-jeans', 'Jaqueta jeans', 'Jeans', 'casual urbano', 'faculdade viagem encontro'],
  ['vestido-curto', 'Vestido preto curto', 'Cetim', 'elegante romantico', 'festa jantar encontro'],
  ['vestido-midi', 'Vestido midi cereja', 'Algodão', 'romantico classico', 'jantar encontro trabalho'],
  ['reta', 'Calça reta grafite', 'Jeans', 'casual urbano', 'faculdade viagem encontro conforto'],
  ['wide', 'Wide leg areia', 'Algodão', 'elegante classico', 'trabalho jantar'],
  ['legging', 'Legging preta', 'Nylon', 'esportivo casual', 'esporte conforto viagem'],
  ['saia-midi', 'Saia midi lavanda', 'Cetim', 'romantico elegante', 'jantar encontro'],
  ['saia-mini', 'Saia mini jeans', 'Jeans', 'casual urbano', 'festa encontro faculdade'],
  ['short-alfaiataria', 'Short de alfaiataria', 'Algodão', 'casual elegante', 'viagem conforto'],
  ['tenis-plataforma', 'Tênis plataforma branco', 'Borracha', 'casual urbano', 'faculdade conforto viagem encontro'],
  ['tenis-azul', 'Tênis azul', 'Borracha', 'esportivo casual', 'esporte conforto viagem'],
  ['sapato-preto', 'Sapato preto', 'Couro', 'classico elegante', 'trabalho jantar festa'],
  ['sandalia-tiras', 'Sandália de tiras', 'Couro', 'romantico elegante', 'jantar encontro festa'],
  ['meia', 'Meia cinza', 'Algodão', 'casual esportivo', 'esporte conforto faculdade'],
  ['cinto', 'Cinto preto', 'Couro', 'classico urbano', 'trabalho faculdade jantar'],
  ['bolsa-mao', 'Bolsa preta', 'Couro', 'classico urbano', 'faculdade trabalho jantar encontro viagem'],
  ['bolsa-mini', 'Mini bolsa rosa', 'Couro', 'criativo romantico', 'festa encontro'],
  ['oculos-grau', 'Óculos de grau', 'Acetato', 'classico casual', 'faculdade trabalho'],
  ['oculos-gatinho', 'Óculos gatinho', 'Acetato', 'criativo elegante', 'viagem festa'],
  ['brinco-argola', 'Argola dourada', 'Metal', 'casual classico', 'faculdade trabalho jantar encontro conforto viagem'],
  ['brinco-gema', 'Brinco pendente rosa', 'Metal', 'romantico criativo', 'festa encontro'],
  ['colar-fino', 'Colar de coração', 'Metal', 'romantico casual', 'encontro jantar faculdade'],
  ['piercing-argola', 'Argolinha de orelha', 'Metal', 'urbano', 'faculdade festa'],
  ['relogio', 'Relógio preto', 'Couro', 'classico', 'trabalho jantar faculdade'],
  ['anel-fino', 'Anel fino dourado', 'Metal', 'classico romantico', 'jantar encontro trabalho'],
];
export const demoPieces = () => ROWS.map(([model, name, material, styles, occasions, color, color2, pattern], i) => ({
  id: 'demo-' + model, demo: true, name, category: MODEL[model].category, model, material,
  color: color ?? MODEL[model].base, color2: color2 ?? (MODEL[model].tex ? '' : MODEL[model].look.color2 ?? ''), pattern: pattern ?? 'liso',
  styles: styles.split(' '), occasions: occasions.split(' '), notes: 'Peça de demonstração.', favorite: false, photos: [], createdAt: i,
}));