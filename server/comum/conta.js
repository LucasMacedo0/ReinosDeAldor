/* A conta do que o servidor deu (a.cl), de onde a conferência do salvamento tira o que pode entrar:
   [época, experiência, riqueza, peso das peças de pet, fragmentos que os itens rendem desmontados, monstros da Torre, monstros] */
const CAMPOS = [1, 2, 3, 4, 5, 6];

/* soma: [experiência, riqueza, peso, fragmentos, da Torre, monstros]. Sem conta ainda, começa uma (epoca é só um nome que não se repete) */
export const somaConta = (cl, soma, epoca) => [
  cl ? cl[0] : epoca || Math.random().toString(36).slice(2, 10),
  ...CAMPOS.map(i => ((cl && +cl[i]) || 0) + (+soma[i - 1] || 0)),
];
