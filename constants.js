// Vocabulário do app. Os ids são os mesmos usados por server/ai.mjs e supabase/schema.sql.
export const CATEGORIES = [
  { id: 'cabelo', label: 'Cabelo', focus: 'cabelo', group: 'Boneco', character: true },
  { id: 'rosto', label: 'Rosto', focus: 'rosto', group: 'Boneco', character: true },
  { id: 'oculos', label: 'Óculos', one: 'óculos', focus: 'olhos', group: 'Acessórios' },
  { id: 'brincos', label: 'Brincos', one: 'brincos', focus: 'orelha', group: 'Acessórios' },
  { id: 'colares', label: 'Colares', one: 'colar', focus: 'pescoco', group: 'Acessórios' },
  { id: 'piercings', label: 'Piercings', one: 'piercing', focus: 'orelha', group: 'Acessórios' },
  { id: 'blusas', label: 'Blusas', one: 'blusa', focus: 'busto', group: 'Roupas' },
  { id: 'jaquetas', label: 'Jaquetas', one: 'jaqueta', focus: 'busto', group: 'Roupas' },
  { id: 'vestidos', label: 'Vestidos', one: 'vestido', focus: 'corpo', group: 'Roupas' },
  { id: 'calcas', label: 'Calças', one: 'calça', focus: 'pernas', group: 'Roupas' },
  { id: 'saias', label: 'Saias', one: 'saia', focus: 'pernas', group: 'Roupas' },
  { id: 'shorts', label: 'Shorts', one: 'short', focus: 'pernas', group: 'Roupas' },
  { id: 'cintos', label: 'Cintos', one: 'cinto', focus: 'cintura', group: 'Acessórios' },
  { id: 'bolsas', label: 'Bolsas', one: 'bolsa', focus: 'cintura', group: 'Acessórios' },
  { id: 'pulseiras', label: 'Pulseiras', one: 'pulseira', focus: 'maos', group: 'Acessórios' },
  { id: 'aneis', label: 'Anéis', one: 'anel', focus: 'maos', group: 'Acessórios' },
  { id: 'meias', label: 'Meias', one: 'meia', focus: 'pes', group: 'Calçados' },
  { id: 'tenis', label: 'Tênis', one: 'tênis', focus: 'pes', group: 'Calçados' },
  { id: 'sapatos', label: 'Sapatos', one: 'sapato', focus: 'pes', group: 'Calçados' },
  { id: 'sandalias', label: 'Sandálias', one: 'sandália', focus: 'pes', group: 'Calçados' },
];
export const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
export const WEARABLE = CATEGORIES.filter((c) => !c.character);

export const OCCASIONS = { faculdade: 'Faculdade', trabalho: 'Trabalho', jantar: 'Jantar', encontro: 'Encontro', festa: 'Festa', conforto: 'Conforto', esporte: 'Esporte', viagem: 'Viagem' };
export const STYLES = { casual: 'Casual', elegante: 'Elegante', esportivo: 'Esportivo', romantico: 'Romântico', urbano: 'Urbano', classico: 'Clássico', criativo: 'Criativo' };
export const PATTERNS = { liso: 'Liso', listrado: 'Listrado', floral: 'Floral', xadrez: 'Xadrez', poa: 'Poá', estampado: 'Estampado' };
export const MATERIALS = ['Algodão', 'Jeans', 'Canelado', 'Moletom', 'Couro', 'Cetim', 'Nylon', 'Tricô', 'Linho', 'Metal', 'Borracha', 'Acetato', 'Outro'];
/** Material informado na ficha -> tecido 3D mais parecido */
export const FABRIC_OF = { Algodão: 'algodao', Linho: 'algodao', Jeans: 'jeans', Canelado: 'canelado', Tricô: 'canelado', Moletom: 'moletom', Couro: 'couro', Cetim: 'cetim', Nylon: 'nylon', Borracha: 'borracha' };

/** Vestir uma categoria retira as que não combinam fisicamente com ela. */
export const CONFLICTS = {
  vestidos: ['blusas', 'calcas', 'saias', 'shorts'], blusas: ['vestidos'],
  calcas: ['vestidos', 'saias', 'shorts'], saias: ['vestidos', 'calcas', 'shorts'], shorts: ['vestidos', 'calcas', 'saias'],
  tenis: ['sapatos', 'sandalias'], sapatos: ['tenis', 'sandalias'], sandalias: ['tenis', 'sapatos'],
};
/** Identificador único. randomUUID não existe em http fora de localhost (celular na rede Wi-Fi). */
export const uid = () => crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
