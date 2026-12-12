// Textos compartidos por el cliente (app.js) y el servidor (lib/pages.js):
// lo que ven los buscadores es exactamente lo que ve la gente.

export const SITE = {
  name: 'Me lo pido',
  tagline: 'Listas de deseos para compartir',
  description: 'Crea tu lista de deseos con enlaces de Amazon, Decathlon, El Corte Inglés o cualquier tienda, compártela y deja que tus amigos se apunten a regalarte algo sin repetir y sin que sepas quién.',
};

export const HERO = {
  lead: 'Pega enlaces de Amazon, Decathlon, El Corte Inglés o cualquier tienda. Comparte tu lista y deja que se apunten a lo que quieren regalarte, sin que sepas quién.',
};

export const STEPS = [
  { title: 'Pega el enlace', text: 'Sacamos solos la foto, el nombre y el precio del producto.' },
  { title: 'Comparte', text: 'Tu lista es privada hasta que decidas: con enlace o pública.' },
  { title: 'Se apuntan', text: 'Cada deseo muestra cuánta gente quiere regalarlo. Nunca quién.' },
];

export const FAQ = [
  {
    q: '¿Qué es Me lo pido?',
    a: 'Me lo pido es una web gratuita para hacer listas de deseos y compartirlas. Pegas el enlace de lo que te gustaría recibir, compartes tu lista y tus amigos o tu familia ven qué te hace ilusión y se apuntan a regalarlo.',
  },
  {
    q: '¿Cómo evito que me regalen lo mismo dos veces?',
    a: 'Cada deseo muestra cuántas personas se han apuntado a regalarlo. Quien va a comprar ve si alguien ya se ha adelantado y puede elegir otra cosa, así no se repiten regalos.',
  },
  {
    q: '¿Sabré quién me va a regalar cada cosa?',
    a: 'No. Solo se ve el número de personas apuntadas, nunca sus nombres. La sorpresa se mantiene hasta el día de los regalos.',
  },
  {
    q: '¿De qué tiendas puedo añadir productos?',
    a: 'De casi cualquier tienda online: Amazon, Decathlon, El Corte Inglés, Zara, IKEA, Fnac, MediaMarkt, PcComponentes y muchas más. Basta con pegar el enlace del producto.',
  },
  {
    q: '¿Quién puede ver mi lista?',
    a: 'Tú decides. Privada: solo la ves tú. Con enlace: la ve quien tenga el enlace. Pública: además aparece en la portada. Las listas nuevas empiezan siendo privadas.',
  },
  {
    q: '¿Cuánto cuesta?',
    a: 'Nada. Me lo pido es gratis. Algunos enlaces de Amazon llevan nuestra etiqueta de afiliado: si alguien compra a través de ellos, Amazon nos paga una pequeña comisión sin que el precio cambie.',
  },
  {
    q: '¿Sirve para cumpleaños, bodas o el amigo invisible?',
    a: 'Sí. Me lo pido sirve para cualquier ocasión del año: cumpleaños, Navidad, Reyes, bodas, nacimientos, el amigo invisible o simplemente para guardar ideas de regalo.',
  },
];

// ---------- amigo invisible ----------
export const SANTA = {
  title: 'Amigo invisible online gratis',
  lead: 'Organiza el sorteo del amigo invisible sin papelitos: crea el grupo, comparte el enlace por WhatsApp y sortea con un clic. Cada persona ve solo a quién le regala, con su lista de deseos para acertar.',
  steps: [
    { title: 'Crea el grupo', text: 'Ponle nombre, presupuesto y fecha. Tú también participas.' },
    { title: 'Comparte el enlace', text: 'Mándalo al grupo de WhatsApp. Cada uno se une con su cuenta de Google.' },
    { title: 'Sortea', text: 'Con tres personas o más, pulsa sortear. Nadie se toca a sí mismo y ni quien organiza ve el resultado.' },
    { title: 'Acierta', text: 'Cada uno ve a quién le regala y su lista de deseos. Se acabó regalar a ciegas.' },
  ],
  faq: [
    { q: '¿Cómo se hace un amigo invisible online?', a: 'Crea un grupo en Me lo pido, comparte el enlace con los participantes y, cuando estén todos, pulsa «Hacer el sorteo». A cada persona le aparece a quién le tiene que regalar.' },
    { q: '¿Quien organiza puede ver a quién le ha tocado a cada uno?', a: 'No. Cada participante solo ve su propia asignación. Quien organiza participa como uno más y tampoco conoce el resto.' },
    { q: '¿Cuántas personas hacen falta?', a: 'Un mínimo de tres y un máximo de cien por grupo.' },
    { q: '¿Cómo sé qué regalar?', a: 'Cada participante tiene su lista de deseos con enlaces de cualquier tienda. Al hacer el sorteo ves la lista de la persona que te ha tocado, respetando el presupuesto del grupo.' },
    { q: '¿Es gratis?', a: 'Sí, completamente gratis y sin anuncios. Solo hace falta una cuenta de Google para unirse.' },
  ],
};
