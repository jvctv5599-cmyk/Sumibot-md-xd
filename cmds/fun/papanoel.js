export default {
  command: 'papanoel',
  category: 'fun',
  description: 'Recibe un saludo de Papá Noel.',
  async run({ msg, text, pushname }) {
    const nombre = text?.trim() || pushname || msg.pushName || 'amigo';
    return msg.reply(
      `🎅 ¡Jo, jo, jo, ${nombre}! Papá Noel pasó por aquí para desearte una Navidad llena de alegría, cariño y muchos regalos. 🎄🎁`
    );
  }
};
